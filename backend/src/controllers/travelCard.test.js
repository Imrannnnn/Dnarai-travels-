import { travelCardController, autoExpireTravelCards } from './travelCard.controller.js';

describe('Travel Card Controller & Automation Logic', () => {
  test('travelCardController defines all required CRUD and operational methods', () => {
    expect(typeof travelCardController.getTravelCards).toBe('function');
    expect(typeof travelCardController.createTravelCard).toBe('function');
    expect(typeof travelCardController.getTravelCardById).toBe('function');
    expect(typeof travelCardController.deleteTravelCard).toBe('function');
    expect(typeof autoExpireTravelCards).toBe('function');
  });
});
