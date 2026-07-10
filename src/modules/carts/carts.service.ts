import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { I18nService, SupportedLanguage } from '../../common/i18n/i18n.service';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { Order, OrderStatus } from '../orders/entities/order.entity';
import { Payment, PaymentProvider, PaymentStatus } from '../payments/entities/payment.entity';
import { SurpriseBag, SurpriseBagStatus } from '../surprise-bags/entities/surprise-bag.entity';
import { AddCartItemDto } from './dto/add-cart-item.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';
import { CartItem } from './entities/cart-item.entity';
import { Cart, CartStatus } from './entities/cart.entity';
import { CartCheckoutResult } from './interfaces/cart-checkout-result.interface';

const ORDER_RESERVATION_MINUTES = 15;

@Injectable()
export class CartsService {
  constructor(
    @InjectRepository(Cart)
    private readonly cartsRepository: Repository<Cart>,
    @InjectRepository(CartItem)
    private readonly cartItemsRepository: Repository<CartItem>,
    private readonly dataSource: DataSource,
    private readonly i18n: I18nService,
  ) {}

  async getCart(user: AuthenticatedUser): Promise<Cart> {
    const existingCart = await this.cartsRepository.findOne({
      where: { consumerId: user.id, status: CartStatus.ACTIVE },
      relations: { items: { bag: true }, store: true },
      order: { items: { createdAt: 'ASC' } },
    });

    if (existingCart) {
      return existingCart;
    }

    return this.cartsRepository.save(
      this.cartsRepository.create({
        consumerId: user.id,
        status: CartStatus.ACTIVE,
        storeId: null,
        items: [],
      }),
    );
  }

  async addItem(
    user: AuthenticatedUser,
    dto: AddCartItemDto,
    language: SupportedLanguage = 'en',
    now = new Date(),
  ): Promise<Cart> {
    return this.dataSource.transaction(async (manager) => {
      const bag = await manager.findOne(SurpriseBag, {
        where: { id: dto.bagId },
      });

      this.assertBagAvailable(bag, dto.quantity, language, now);

      let cart = await manager.findOne(Cart, {
        where: { consumerId: user.id, status: CartStatus.ACTIVE },
        relations: { items: { bag: true } },
      });

      if (!cart) {
        cart = await manager.save(
          manager.create(Cart, {
            consumerId: user.id,
            status: CartStatus.ACTIVE,
            storeId: bag.storeId,
            items: [],
          }),
        );
      }

      if (cart.storeId && cart.storeId !== bag.storeId) {
        throw new BadRequestException(this.i18n.translate('cart.mixedStore', language));
      }

      cart.storeId = bag.storeId;
      cart.items ??= [];

      const existingItem = cart.items.find((item) => item.bagId === bag.id);
      const nextQuantity = (existingItem?.quantity ?? 0) + dto.quantity;

      if (bag.availableQuantity < nextQuantity) {
        throw new BadRequestException(this.i18n.translate('order.quantityUnavailable', language));
      }

      if (existingItem) {
        existingItem.quantity = nextQuantity;
        existingItem.unitPriceSnapshot = bag.discountedPrice;
        await manager.save(existingItem);
      } else {
        const item = await manager.save(
          manager.create(CartItem, {
            cartId: cart.id,
            bagId: bag.id,
            quantity: dto.quantity,
            unitPriceSnapshot: bag.discountedPrice,
          }),
        );
        item.bag = bag;
        cart.items.push(item);
      }

      return this.reloadCartForUser(user.id, manager, cart);
    });
  }

  async updateItem(
    user: AuthenticatedUser,
    itemId: string,
    dto: UpdateCartItemDto,
    language: SupportedLanguage = 'en',
    now = new Date(),
  ): Promise<Cart> {
    const item = await this.cartItemsRepository.findOne({
      where: { id: itemId },
      relations: { cart: true, bag: true },
    });

    if (!item) {
      throw new NotFoundException(this.i18n.translate('cart.itemNotFound', language));
    }

    this.assertCartOwner(item.cart, user, language);
    this.assertBagAvailable(item.bag, dto.quantity, language, now);

    item.quantity = dto.quantity;
    await this.cartItemsRepository.save(item);

    return this.getCart(user);
  }

  async removeItem(
    user: AuthenticatedUser,
    itemId: string,
    language: SupportedLanguage = 'en',
  ): Promise<Cart> {
    const item = await this.cartItemsRepository.findOne({
      where: { id: itemId },
      relations: { cart: true },
    });

    if (!item) {
      throw new NotFoundException(this.i18n.translate('cart.itemNotFound', language));
    }

    this.assertCartOwner(item.cart, user, language);
    await this.cartItemsRepository.delete(item.id);

    const cart = await this.getCart(user);
    return this.resetStoreIfEmpty(cart);
  }

  async clearCart(user: AuthenticatedUser): Promise<Cart> {
    const cart = await this.getCart(user);

    if (cart.items.length > 0) {
      await this.cartItemsRepository.delete({ cartId: cart.id });
    }

    cart.items = [];
    cart.storeId = null;

    return this.cartsRepository.save(cart);
  }

  async checkout(
    user: AuthenticatedUser,
    language: SupportedLanguage = 'en',
    now = new Date(),
  ): Promise<CartCheckoutResult> {
    return this.dataSource.transaction(async (manager) => {
      const cart = await manager.findOne(Cart, {
        where: { consumerId: user.id, status: CartStatus.ACTIVE },
        relations: { items: { bag: true } },
      });

      if (!cart || cart.items.length === 0) {
        throw new BadRequestException(this.i18n.translate('cart.empty', language));
      }

      const orders: Order[] = [];

      for (const item of cart.items) {
        const bag = await manager.findOne(SurpriseBag, {
          where: { id: item.bagId },
          lock: { mode: 'pessimistic_write' },
        });

        this.assertBagAvailable(bag, item.quantity, language, now);

        bag.availableQuantity -= item.quantity;
        if (bag.availableQuantity === 0) {
          bag.status = SurpriseBagStatus.SOLD_OUT;
        }
        await manager.save(bag);

        const order = await manager.save(
          manager.create(Order, {
            consumerId: user.id,
            bagId: bag.id,
            storeId: bag.storeId,
            quantity: item.quantity,
            totalAmount: this.calculateTotalAmount(item.unitPriceSnapshot, item.quantity),
            status: OrderStatus.PENDING,
            qrCodeSecret: randomUUID(),
            expiresAt: this.calculateExpiresAt(now),
          }),
        );

        order.payment = await manager.save(
          manager.create(Payment, {
            orderId: order.id,
            consumerId: user.id,
            provider: PaymentProvider.MANUAL,
            status: PaymentStatus.PENDING,
            amount: order.totalAmount,
            currency: 'EGP',
            metadata: { source: 'cart' },
          }),
        );
        orders.push(order);
      }

      await manager.remove(cart.items);
      cart.items = [];
      cart.storeId = null;
      const savedCart = await manager.save(cart);

      return { cart: savedCart, orders };
    });
  }

  private async reloadCartForUser(userId: string, manager: EntityManager, fallback: Cart): Promise<Cart> {
    const cart = await manager.findOne(Cart, {
      where: { consumerId: userId, status: CartStatus.ACTIVE },
      relations: { items: { bag: true }, store: true },
      order: { items: { createdAt: 'ASC' } },
    });

    return cart ?? fallback;
  }

  private async resetStoreIfEmpty(cart: Cart): Promise<Cart> {
    if (cart.items.length > 0) {
      return cart;
    }

    cart.storeId = null;
    return this.cartsRepository.save(cart);
  }

  private assertCartOwner(cart: Cart, user: AuthenticatedUser, language: SupportedLanguage): void {
    if (cart.consumerId !== user.id) {
      throw new ForbiddenException(this.i18n.translate('cart.forbidden', language));
    }
  }

  private assertBagAvailable(
    bag: SurpriseBag | null,
    quantity: number,
    language: SupportedLanguage,
    now: Date,
  ): asserts bag is SurpriseBag {
    if (!bag) {
      throw new NotFoundException(this.i18n.translate('bag.notFound', language));
    }

    if (bag.status !== SurpriseBagStatus.ACTIVE || bag.expirationTime <= now) {
      throw new BadRequestException(this.i18n.translate('bag.unavailable', language));
    }

    if (bag.availableQuantity < quantity) {
      throw new BadRequestException(this.i18n.translate('order.quantityUnavailable', language));
    }
  }

  private calculateTotalAmount(unitPrice: string, quantity: number): string {
    return (Number(unitPrice) * quantity).toFixed(2);
  }

  private calculateExpiresAt(now: Date): Date {
    return new Date(now.getTime() + ORDER_RESERVATION_MINUTES * 60 * 1000);
  }
}
