import mongoose, { type Model } from 'mongoose';

const orderItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.Mixed,
    required: false,
  },
  name: { type: String, required: true },
  image: { type: String, default: '' },
  price: { type: Number, required: true },
  quantity: { type: Number, required: true, default: 1, min: 1 },
});

const orderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false,
    },
    customerName: { type: String, default: 'Valued Patron' },
    customerEmail: { type: String, default: '' },
    customerPhone: { type: String, default: '' },
    orderItems: [orderItemSchema],
    shippingAddress: {
      fullName: { type: String, default: 'Valued Patron' },
      phone: { type: String, default: '' },
      street: { type: String, default: '' },
      city: { type: String, default: '' },
      state: { type: String, default: 'Telangana' },
      postalCode: { type: String, default: '' },
      country: { type: String, default: 'India' },
    },
    paymentMethod: {
      type: String,
      required: true,
      default: 'UPI / QR Code',
    },
    paymentProofUrl: {
      type: String,
      default: '',
    },
    paymentResult: {
      id: { type: String },
      status: { type: String },
      update_time: { type: String },
      email_address: { type: String },
      method: { type: String },
      upiId: { type: String },
      paidAt: { type: Date },
      screenshotUrl: { type: String, default: '' },
      utrNumber: { type: String, default: '' },
    },
    itemsPrice: { type: Number, required: true, default: 0.0 },
    shippingPrice: { type: Number, required: true, default: 0.0 },
    taxPrice: { type: Number, required: true, default: 0.0 },
    totalPrice: { type: Number, required: true, default: 0.0 },
    isPaid: { type: Boolean, required: true, default: false },
    paidAt: { type: Date },
    isDelivered: { type: Boolean, required: true, default: false },
    deliveredAt: { type: Date },
    status: {
      type: String,
      enum: ['Placed', 'Accepted', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'],
      default: 'Placed',
    },
  },
  {
    timestamps: true,
  }
);

export const Order: Model<any> =
  (mongoose.models.Order as Model<any>) || mongoose.model<any>('Order', orderSchema);

export default Order;
