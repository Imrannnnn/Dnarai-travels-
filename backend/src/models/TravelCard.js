import mongoose from 'mongoose';

const TravelCardLegSchema = new mongoose.Schema(
  {
    originCity: { type: String, trim: true, default: '' },
    originState: { type: String, trim: true, default: '' },
    originIata: { type: String, trim: true, default: '' },
    destCity: { type: String, trim: true, default: '' },
    destState: { type: String, trim: true, default: '' },
    destIata: { type: String, trim: true, default: '' },
    departureDate: { type: String, trim: true, default: '' }, // YYYY-MM-DD
    departureTime: { type: String, trim: true, default: '' },
    watDepTime: { type: String, trim: true, default: '' },
    arrivalDate: { type: String, trim: true, default: '' }, // YYYY-MM-DD
    arrivalTime: { type: String, trim: true, default: '' },
    watArrTime: { type: String, trim: true, default: '' },
    airline: { type: String, trim: true, default: '' },
    flightNumber: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const TravelCardSchema = new mongoose.Schema(
  {
    passengerName: {
      type: String,
      required: true,
      trim: true,
    },
    passengerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Passenger',
      index: true,
    },
    clientMode: {
      type: String,
      enum: ['registered', 'manual'],
      default: 'manual',
    },
    greeting: {
      type: String,
      trim: true,
      default: 'INTERNAL TRAVEL CARD',
    },
    cardTitle: {
      type: String,
      trim: true,
      default: 'Journey & Time-Zone Overview',
    },
    showTimes: {
      type: Boolean,
      default: true,
    },
    legs: {
      type: [TravelCardLegSchema],
      default: [],
    },
    travelDate: {
      type: String, // Primary flight departure date: YYYY-MM-DD
      required: true,
      index: true,
    },
    returnDate: {
      type: String, // YYYY-MM-DD (if return flight)
    },
    flightSummary: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: ['active', 'expired', 'cancelled'],
      default: 'active',
      index: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    createdByName: {
      type: String,
      trim: true,
    },
    linkedDutyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Duty',
    },
  },
  { timestamps: true }
);

TravelCardSchema.index({ status: 1, travelDate: 1 });

export const TravelCard = mongoose.model('TravelCard', TravelCardSchema);
