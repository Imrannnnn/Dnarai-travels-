import mongoose from 'mongoose';
import { TravelCard } from '../models/TravelCard.js';
import { Duty } from '../models/Duty.js';
import { DutyAssignment } from '../models/DutyAssignment.js';
import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';
import { ScheduleService, formatDateYMD } from '../services/ScheduleService.js';
import { PushService } from '../services/PushService.js';

/**
 * Helper to calculate expiration date for a travel card
 */
function calculateExpiryDate(legs, travelDate) {
  let latestDateStr = travelDate;
  let latestTimeStr = '23:59';

  if (Array.isArray(legs) && legs.length > 0) {
    for (const leg of legs) {
      const legDate = leg.arrivalDate || leg.departureDate;
      const legTime = leg.arrivalTime || leg.departureTime;
      if (legDate && (!latestDateStr || legDate >= latestDateStr)) {
        latestDateStr = legDate;
        if (legTime) latestTimeStr = legTime;
      }
    }
  }

  if (!latestDateStr) {
    const d = new Date();
    d.setHours(d.getHours() + 24);
    return d;
  }

  // Parse YYYY-MM-DD
  try {
    const [year, month, day] = latestDateStr.split('-').map(Number);
    const [hours, minutes] = (latestTimeStr || '23:59').split(':').map(Number);

    // Create UTC date with extra 4 hours buffer after flight time
    const expiry = new Date(Date.UTC(year, (month || 1) - 1, day || 1, hours || 23, minutes || 59, 0));
    expiry.setHours(expiry.getHours() + 4);
    return expiry;
  } catch (_e) {
    const fallback = new Date();
    fallback.setDate(fallback.getDate() + 2);
    return fallback;
  }
}

/**
 * Automatically mark travel cards past their expiration date as 'expired'
 */
export async function autoExpireTravelCards() {
  try {
    const now = new Date();
    const result = await TravelCard.updateMany(
      { status: 'active', expiresAt: { $lt: now } },
      { $set: { status: 'expired' } }
    );
    if (result.modifiedCount > 0) {
      console.log(`[TravelCard] Auto-expired ${result.modifiedCount} flight travel card(s) that passed their flight time.`);
    }
  } catch (err) {
    console.error('[TravelCard] Error auto-expiring travel cards:', err);
  }
}

export const travelCardController = {
  /**
   * GET /api/travel-cards
   * Returns all travel cards visible to all staff and admin.
   * Auto-expires cards whose flights have passed.
   */
  async getTravelCards(req, res, next) {
    try {
      await autoExpireTravelCards();

      const { status = 'active' } = req.query;
      const filter = {};

      if (status === 'active') {
        filter.status = 'active';
      } else if (status === 'expired') {
        filter.status = 'expired';
      } else if (status === 'cancelled') {
        filter.status = 'cancelled';
      }
      // if status === 'all', no status filter applied

      const cards = await TravelCard.find(filter)
        .populate('createdBy', 'name email role')
        .populate('passengerId', 'fullName email phone')
        .sort({ travelDate: 1, createdAt: -1 })
        .lean();

      res.json({
        ok: true,
        cards,
        total: cards.length,
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * POST /api/travel-cards
   * Creates a new TravelCard and automatically creates a task (Duty)
   * for the staff on duty on that travel date to "send reminder to the group of the flight".
   */
  async createTravelCard(req, res, next) {
    try {
      const {
        passengerName,
        passengerId,
        clientMode = 'manual',
        greeting = 'INTERNAL TRAVEL CARD',
        cardTitle = 'Journey & Time-Zone Overview',
        showTimes = true,
        legs = [],
      } = req.body;

      if (!passengerName || !passengerName.trim()) {
        return res.status(400).json({ ok: false, message: 'Client/Passenger name is required' });
      }

      // Determine primary travel departure date
      const validLegs = Array.isArray(legs) ? legs : [];
      let travelDate = '';
      for (const leg of validLegs) {
        if (leg.departureDate && leg.departureDate.trim()) {
          travelDate = leg.departureDate.trim();
          break;
        }
      }

      if (!travelDate) {
        travelDate = formatDateYMD(new Date());
      }

      // Determine return date if multi-leg
      let returnDate = '';
      if (validLegs.length > 1) {
        const lastLeg = validLegs[validLegs.length - 1];
        if (lastLeg.departureDate && lastLeg.departureDate !== travelDate) {
          returnDate = lastLeg.departureDate;
        }
      }

      // Build summary of flights
      const firstLeg = validLegs[0] || {};
      const airlineName = firstLeg.airline || 'Flight';
      const originStr = firstLeg.originIata || firstLeg.originCity || 'DEP';
      const destStr = firstLeg.destIata || firstLeg.destCity || 'ARR';
      const flightNumStr = firstLeg.flightNumber ? ` ${firstLeg.flightNumber}` : '';
      const flightSummary = `${airlineName}${flightNumStr} (${originStr} → ${destStr})`;

      // Calculate expiration date
      const expiresAt = calculateExpiryDate(validLegs, travelDate);

      // Resolve creator
      const creator = await User.findById(req.user.sub).select('name email').lean();
      const createdByName = creator?.name || creator?.email || 'Agency Staff';

      // 1. Create the TravelCard document
      const travelCard = await TravelCard.create({
        passengerName: passengerName.trim(),
        passengerId: passengerId || null,
        clientMode,
        greeting: greeting.trim(),
        cardTitle: cardTitle.trim(),
        showTimes: Boolean(showTimes),
        legs: validLegs,
        travelDate,
        returnDate: returnDate || undefined,
        flightSummary,
        status: 'active',
        expiresAt,
        createdBy: req.user.sub,
        createdByName,
      });

      // 2. Automatically create Task (Duty) for Staff on Duty on the travel date
      let createdDuty = null;
      let assignedCount = 0;

      try {
        const legsDescription = validLegs
          .map((l, idx) => {
            const depT = l.watDepTime ? `${l.departureTime || ''} (WAT: ${l.watDepTime})` : l.departureTime || '--:--';
            return `Leg ${idx + 1}: ${l.airline || 'Airline'} ${l.flightNumber || ''} | ${l.originCity || l.originIata} → ${l.destCity || l.destIata} | Date: ${l.departureDate || travelDate} at ${depT}`;
          })
          .join('\n');

        const dutyTitle = `Send reminder to the group of the flight: ${passengerName.trim()} (${flightSummary}) - ${travelDate}`;
        const dutyDescription = `✈️ Travel Card Flight Reminder Task:\nPassenger: ${passengerName.trim()}\nFlight Date: ${travelDate}\n${legsDescription}\n\nPlease send the flight reminder & travel card to the client flight WhatsApp group at 08:00 AM on the day of travel.`;

        const normalizedChecklist = [
          { id: new mongoose.Types.ObjectId().toString(), text: `Send reminder to the flight group on WhatsApp (${passengerName.trim()})` },
          { id: new mongoose.Types.ObjectId().toString(), text: `Share generated Travel Card with client/group` },
          { id: new mongoose.Types.ObjectId().toString(), text: `Confirm client acknowledged flight timing (${originStr} → ${destStr})` },
        ];

        // Create the Duty
        createdDuty = await Duty.create({
          title: dutyTitle,
          description: dutyDescription,
          dueDate: travelDate,
          dueTime: '08:00', // 8:00 AM on the travel date
          priority: 'high',
          assignmentType: 'all_on_duty',
          sendPush: true,
          sendEmail: true,
          createdBy: req.user.sub,
          status: 'pending',
          checklist: normalizedChecklist,
        });

        // Resolve staff on duty for travel date
        const onDutyStaff = await ScheduleService.getStaffOnDuty(travelDate);
        if (onDutyStaff && onDutyStaff.length > 0) {
          for (const item of onDutyStaff) {
            if (!item.user?._id) continue;
            const staffId = item.user._id;

            await DutyAssignment.create({
              dutyId: createdDuty._id,
              staffId,
              assignmentSource: 'SCHEDULE',
              status: 'pending',
              assignedAt: new Date(),
              checklist: normalizedChecklist.map((c) => ({
                id: c.id,
                text: c.text,
                completed: false,
                completedAt: null,
              })),
              percentageDone: 0,
            });

            // Send in-app notification to staff on duty
            await Notification.create({
              recipientUserId: staffId,
              type: 'duty_assigned',
              title: '✈️ Flight Reminder Duty Assigned',
              message: `You are on duty on ${travelDate}. Task: Send flight reminder to the group for ${passengerName.trim()} (${flightSummary}).`,
              deliveryMethod: 'in_app',
              relatedDutyId: createdDuty._id,
              dedupeKey: `travel_card_duty:${createdDuty._id}:${staffId}`,
            }).catch((err) => {
              if (err?.code !== 11000) console.error('[Notification] Error creating flight duty notification:', err);
            });

            // Send push notification
            PushService.sendPushNotification(item.user, {
              title: `✈️ Flight Reminder Duty: ${passengerName.trim()}`,
              body: `Task for ${travelDate} 8:00 AM: Send reminder to group of flight (${flightSummary})`,
              url: '/staff-duties',
              type: 'duty_assigned',
            }).catch((e) => console.error('[Push] Travel card reminder push failed:', e));

            assignedCount++;
          }
        }

        // Link duty to travel card
        travelCard.linkedDutyId = createdDuty._id;
        await travelCard.save();
      } catch (dutyErr) {
        console.error('[TravelCard] Error automatically creating duty assignment for travel card:', dutyErr);
        // Non-blocking for card creation
      }

      res.status(201).json({
        ok: true,
        message: `Travel card created successfully. Task assigned to staff on duty for ${travelDate}.`,
        travelCard,
        duty: createdDuty,
        assignedCount,
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * GET /api/travel-cards/:id
   */
  async getTravelCardById(req, res, next) {
    try {
      const card = await TravelCard.findById(req.params.id)
        .populate('createdBy', 'name email role')
        .populate('passengerId', 'fullName email phone')
        .populate('linkedDutyId')
        .lean();

      if (!card) {
        return res.status(404).json({ ok: false, message: 'Travel card not found' });
      }

      res.json({ ok: true, card });
    } catch (err) {
      next(err);
    }
  },

  /**
   * DELETE /api/travel-cards/:id
   */
  async deleteTravelCard(req, res, next) {
    try {
      const card = await TravelCard.findById(req.params.id);
      if (!card) {
        return res.status(404).json({ ok: false, message: 'Travel card not found' });
      }

      // If linked duty exists, cancel it
      if (card.linkedDutyId) {
        await Duty.findByIdAndUpdate(card.linkedDutyId, { status: 'cancelled' }).catch(() => {});
        await DutyAssignment.updateMany({ dutyId: card.linkedDutyId }, { status: 'cancelled' }).catch(() => {});
      }

      await TravelCard.findByIdAndDelete(req.params.id);

      res.json({ ok: true, message: 'Travel card deleted successfully' });
    } catch (err) {
      next(err);
    }
  },
};
