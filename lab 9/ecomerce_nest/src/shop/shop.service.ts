import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { ShopData } from './shop.types';

@Injectable()
export class ShopService {
  private readonly dataFile = path.resolve(__dirname, '../../data.json');

  private readData(): ShopData {
    if (!fs.existsSync(this.dataFile)) {
      const initialData: ShopData = {
        products: [],
        cart: [],
        orders: [],
        reviews: [],
      };
      this.saveData(initialData);
      return initialData;
    }

    const parsed = JSON.parse(fs.readFileSync(this.dataFile, 'utf8'));

    return {
      products: Array.isArray(parsed.products) ? parsed.products : [],
      cart: Array.isArray(parsed.cart) ? parsed.cart : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
    };
  }

  private saveData(data: ShopData): void {
    fs.writeFileSync(this.dataFile, JSON.stringify(data, null, 2));
  }

  private nextId(items: Array<{ id: number }>): number {
    return items.reduce((largest, item) => Math.max(largest, item.id), 0) + 1;
  }

  getProducts() {
    return this.readData().products;
  }

  getProduct(id: number) {
    const product = this.readData().products.find((item) => item.id === id);
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  addProduct(body: { name: string; price: number }) {
    const data = this.readData();
    const product = { id: this.nextId(data.products), ...body };
    data.products.push(product);
    this.saveData(data);
    return product;
  }

  updateProduct(id: number, body: { name?: string; price?: number }) {
    const data = this.readData();
    const product = data.products.find((item) => item.id === id);

    if (!product) throw new NotFoundException('Product not found');

    if (body.name !== undefined) product.name = body.name;
    if (body.price !== undefined) product.price = body.price;

    this.saveData(data);
    return product;
  }

  deleteProduct(id: number) {
    const data = this.readData();
    const index = data.products.findIndex((item) => item.id === id);

    if (index === -1) throw new NotFoundException('Product not found');

    data.products.splice(index, 1);
    this.saveData(data);
    return { message: 'Product deleted' };
  }

  getCart() {
    return this.readData().cart;
  }

  addToCart(body: { productId: number; quantity: number }) {
    const data = this.readData();
    const product = data.products.find((item) => item.id === body.productId);

    if (!product) throw new NotFoundException('Product not found');

    const item = {
      id: this.nextId(data.cart),
      productId: product.id,
      name: product.name,
      price: product.price,
      quantity: body.quantity,
    };

    data.cart.push(item);
    this.saveData(data);
    return item;
  }

  removeFromCart(id: number) {
    const data = this.readData();
    const index = data.cart.findIndex((item) => item.id === id);

    if (index === -1) throw new NotFoundException('Cart item not found');

    data.cart.splice(index, 1);
    this.saveData(data);
    return { message: 'Item removed from cart' };
  }

  getOrders() {
    return this.readData().orders;
  }

  placeOrder(customer?: string) {
    const data = this.readData();

    if (data.cart.length === 0) {
      throw new BadRequestException('Cart is empty');
    }

    const items = data.cart.map((item) => ({ ...item }));
    const total = Number(
      items.reduce((sum, item) => sum + item.price * item.quantity, 0).toFixed(2),
    );

    const order = {
      id: this.nextId(data.orders),
      customer: customer || 'Guest',
      items,
      total,
      createdAt: new Date().toISOString(),
    };

    data.orders.push(order);
    data.cart = [];
    this.saveData(data);
    return order;
  }

  getReviews() {
    return this.readData().reviews;
  }

  addReview(body: { productId: number; comment: string; rating: number }) {
    const data = this.readData();
    const productExists = data.products.some((item) => item.id === body.productId);

    if (!productExists) throw new NotFoundException('Product not found');

    const review = {
      id: this.nextId(data.reviews),
      productId: body.productId,
      comment: body.comment,
      rating: body.rating,
      createdAt: new Date().toISOString(),
    };

    data.reviews.push(review);
    this.saveData(data);
    return review;
  }
}
