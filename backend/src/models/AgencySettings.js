import mongoose from 'mongoose';

const AgencySettingsSchema = new mongoose.Schema(
  {
    cardProcessingFee: {
      type: Number,
      default: 3000,
      min: 0,
    },
    serviceChargeOneWay: {
      type: Number,
      default: 5000,
      min: 0,
    },
    serviceChargeReturn: {
      type: Number,
      default: 10000,
      min: 0,
    },
    disclaimerText: {
      type: String,
      default:
        'Please note: The airline prices are subject to changes. The earlier you book, the more likely you are to secure a seat at the price shown at this time.',
    },
    footerText: {
      type: String,
      default:
        '-~ *D.Narai*\n*Our services end when you successfully arrive at your destination*',
    },
    dailyConstantDuties: {
      type: [
        {
          id: { type: String, default: () => new mongoose.Types.ObjectId().toString() },
          text: { type: String, required: true, trim: true },
          enabled: { type: Boolean, default: true },
          order: { type: Number, default: 0 },
        },
      ],
      default: [
        { text: 'Check if we have any upcoming flight within 24 hours.', enabled: true, order: 0 },
        { text: 'Check if we have any upcoming flight within the week.', enabled: true, order: 1 },
        { text: 'Check if there has been a change in the timing or route by the airline.', enabled: true, order: 2 },
      ],
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

/**
 * Returns the singleton agency settings document or creates a default one.
 */
AgencySettingsSchema.statics.getSettings = async function () {
  let settings = await this.findOne();
  if (!settings) {
    settings = await this.create({});
  }
  // Ensure default constant duties exist
  if (!settings.dailyConstantDuties || settings.dailyConstantDuties.length === 0) {
    settings.dailyConstantDuties = [
      { id: new mongoose.Types.ObjectId().toString(), text: 'Check if we have any upcoming flight within 24 hours.', enabled: true, order: 0 },
      { id: new mongoose.Types.ObjectId().toString(), text: 'Check if we have any upcoming flight within the week.', enabled: true, order: 1 },
      { id: new mongoose.Types.ObjectId().toString(), text: 'Check if there has been a change in the timing or route by the airline.', enabled: true, order: 2 },
    ];
    await settings.save();
  }
  return settings;
};

export const AgencySettings = mongoose.model('AgencySettings', AgencySettingsSchema);
