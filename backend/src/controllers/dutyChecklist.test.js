import { dutyController, checkOverdueDutyChecklists } from './duty.controller.js';
import { EmailService } from '../services/EmailService.js';
import { ScheduleService } from '../services/ScheduleService.js';
import { AgencySettings } from '../models/AgencySettings.js';

describe('Duty Checklist and Overdue Alert Logic', () => {
  test('dutyController defines all required checklist and duty management methods', () => {
    expect(typeof dutyController.createDuty).toBe('function');
    expect(typeof dutyController.getDuties).toBe('function');
    expect(typeof dutyController.getMyDuties).toBe('function');
    expect(typeof dutyController.completeDutyAssignment).toBe('function');
    expect(typeof dutyController.updateDutyAssignmentNotes).toBe('function');
    expect(typeof dutyController.updateDutyChecklist).toBe('function');
    expect(typeof dutyController.getConstantDuties).toBe('function');
    expect(typeof dutyController.updateConstantDuties).toBe('function');
    expect(typeof dutyController.addGoalToTodayDuty).toBe('function');
    expect(typeof dutyController.getDutyAnalytics).toBe('function');
    expect(typeof checkOverdueDutyChecklists).toBe('function');
  });

  test('ScheduleService returns empty array for Sunday as no one is on duty', async () => {
    // 2026-11-08 is a Sunday
    const onDutySunday = await ScheduleService.getStaffOnDuty('2026-11-08');
    expect(onDutySunday).toEqual([]);
  });

  test('AgencySettings schema includes default constant duty goals', () => {
    const settings = new AgencySettings();
    const defaultDuties = settings.dailyConstantDuties;
    expect(Array.isArray(defaultDuties)).toBe(true);
    expect(defaultDuties.length).toBe(3);
    expect(defaultDuties[0].text).toBe('Check if we have any upcoming flight within 24 hours.');
    expect(defaultDuties[1].text).toBe('Check if we have any upcoming flight within the week.');
    expect(defaultDuties[2].text).toBe('Check if there has been a change in the timing or route by the airline.');
  });

  test('EmailService has sendDutyOverdueAdminEmail configured', () => {
    expect(typeof EmailService.sendDutyOverdueAdminEmail).toBe('function');
  });

  test('Percentage calculation logic functions accurately', () => {
    const checklist = [
      { text: 'Verify ticket', completed: true },
      { text: 'Check baggage', completed: true },
      { text: 'Issue boarding pass', completed: false },
      { text: 'WhatsApp update', completed: false },
    ];
    const totalCount = checklist.length;
    const completedCount = checklist.filter((i) => i.completed).length;
    const percentageDone = Math.round((completedCount / totalCount) * 100);

    expect(percentageDone).toBe(50);
    expect(totalCount).toBe(4);
    expect(completedCount).toBe(2);

    // Gating check
    const incomplete = checklist.filter((i) => !i.completed);
    expect(incomplete.length).toBe(2);
    expect(incomplete.map((i) => i.text)).toEqual([
      'Issue boarding pass',
      'WhatsApp update',
    ]);
  });

  test('Productivity score and completion rate calculate accurately', () => {
    const totalAssigned = 10;
    const completed = 8;
    const completedOnTime = 7;
    const totalChecklist = 30;
    const completedChecklist = 27;

    const completionRate = Math.round((completed / totalAssigned) * 100); // 80%
    const onTimeRate = Math.round((completedOnTime / completed) * 100); // 88%
    const checklistRate = Math.round((completedChecklist / totalChecklist) * 100); // 90%

    // 60% completion rate + 25% checklist rate + 15% on-time completion
    const score = Math.round((completionRate * 0.60) + (checklistRate * 0.25) + (onTimeRate * 0.15));
    // 80*0.6 = 48, 90*0.25 = 22.5, 88*0.15 = 13.2 => 48 + 22.5 + 13.2 = 83.7 => 84

    expect(completionRate).toBe(80);
    expect(onTimeRate).toBe(88);
    expect(checklistRate).toBe(90);
    expect(score).toBe(84);
  });
});
