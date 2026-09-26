import { ServiceCategory } from '@prisma/client';
import { areasIn, isTransport, primaryAreaName, rankBundleCandidates, routeOf, tripAreas } from './bundles';

const p = (id: string, category: ServiceCategory, location: string, title = id) => ({ id, category, location, title });

const flightToPokhara = p('flight', ServiceCategory.FLIGHT, 'Kathmandu to Pokhara', 'Kathmandu – Pokhara Flight');
const paragliding = p('para', ServiceCategory.ADVENTURE, 'Pokhara, Nepal', 'Phewa Lake Paragliding');
const sunriseParagliding = p('para2', ServiceCategory.ADVENTURE, 'Pokhara, Nepal', 'Sunrise Paragliding Extended');
const pokharaBungee = p('bungee-pkr', ServiceCategory.ADVENTURE, 'Pokhara, Nepal', 'Hemja Bungee Jump');
const bhoteKoshiBungee = p('bungee-bk', ServiceCategory.ADVENTURE, 'Bhote Koshi, Nepal', 'Bungee Jump at Bhote Koshi');
const pokharaHotel = p('hotel', ServiceCategory.HOTEL, 'Pokhara, Nepal', 'Himalayan Oasis Hotel');
const annapurna = p('abc', ServiceCategory.TREKKING, 'Annapurna Region, Nepal', 'Annapurna Circuit');
const everest = p('ebc', ServiceCategory.TREKKING, 'Khumbu Region, Nepal', 'Everest Base Camp Trek');
const heritage = p('heritage', ServiceCategory.SPIRITUAL_CULTURAL, 'Kathmandu Valley, Nepal', 'Kathmandu Heritage Tour');
const busToPokhara = p('bus', ServiceCategory.TOUR_TRAVEL, 'Kathmandu to Pokhara', 'Tourist Bus');
const flightToLukla = p('lukla', ServiceCategory.FLIGHT, 'Kathmandu to Lukla', 'Kathmandu – Lukla Flight');
const chitwan = p('chitwan', ServiceCategory.TOUR_TRAVEL, 'Chitwan National Park, Nepal', 'Jungle Safari');

const none = new Map<string, number>();

describe('bundle area helpers', () => {
  it('recognises areas and their aliases', () => {
    expect(areasIn('Khumbu Region, Nepal')).toEqual(['everest']);
    expect(areasIn('Chitwan National Park, Nepal')).toEqual(['chitwan']);
    expect(areasIn('Bhote Koshi, Nepal')).toEqual(['bhotekoshi']);
    expect(areasIn('Somewhere else')).toEqual([]);
  });

  it('parses routes and treats them as transport whatever the category', () => {
    expect(routeOf('Kathmandu to Doha (DOH)')).toEqual({ from: 'Kathmandu', to: 'Doha' });
    expect(routeOf('Pokhara, Nepal')).toBeNull();
    expect(isTransport(busToPokhara)).toBe(true);
    expect(isTransport(paragliding)).toBe(false);
  });

  it('gives transport the areas reached through its destination', () => {
    expect([...tripAreas(flightToPokhara)].sort()).toEqual(['annapurna', 'mustang', 'pokhara']);
    expect([...tripAreas(everest)].sort()).toEqual(['everest', 'kathmandu']);
    expect(primaryAreaName(flightToPokhara)).toBe('Pokhara');
    expect(primaryAreaName(annapurna)).toBe('Annapurna');
  });
});

describe('rankBundleCandidates', () => {
  it('pairs a Pokhara flight with Pokhara activities and a place to stay', () => {
    const ranked = rankBundleCandidates(
      flightToPokhara,
      [heritage, everest, paragliding, pokharaBungee, pokharaHotel, chitwan],
      none,
      3,
    );

    // Equal scores fall back to title order, so the bungee edges out paragliding.
    expect(ranked.map((r) => r.item.id)).toEqual(['bungee-pkr', 'para', 'hotel']);
    expect(ranked[0]).toMatchObject({ reason: 'same_area', area: 'Pokhara' });
    expect(ranked[2]).toMatchObject({ reason: 'stay', area: 'Pokhara' });
  });

  it('never offers the same activity twice, or the activity being viewed', () => {
    const fromFlight = rankBundleCandidates(flightToPokhara, [paragliding, sunriseParagliding, bhoteKoshiBungee], none);
    expect(fromFlight.map((r) => r.item.id)).toEqual(['para', 'bungee-bk']);

    const fromParagliding = rankBundleCandidates(paragliding, [sunriseParagliding, pokharaBungee], none);
    expect(fromParagliding.map((r) => r.item.id)).toEqual(['bungee-pkr']);
  });

  it('suggests transport only when it goes to the trip area', () => {
    const forParagliding = rankBundleCandidates(paragliding, [flightToLukla, busToPokhara], none);
    expect(forParagliding.map((r) => r.item.id)).toEqual(['bus']);
    expect(forParagliding[0]).toMatchObject({ reason: 'getting_there', area: 'Pokhara' });

    const forEverest = rankBundleCandidates(everest, [flightToLukla, busToPokhara], none);
    expect(forEverest.map((r) => r.item.id)).toEqual(['lukla']);
  });

  it('relates trips through a hub only when one of them is in it', () => {
    const manaslu = p('manaslu', ServiceCategory.EXPEDITION, 'Manaslu Region, Nepal', 'Manaslu Expedition');
    const ranked = rankBundleCandidates(everest, [manaslu, heritage], none);
    // Kathmandu is Everest's hub, so a Kathmandu tour belongs to the trip; Manaslu
    // merely shares the hub and falls back to a weak, category-only match.
    expect(ranked.map((r) => [r.item.id, r.reason])).toEqual([
      ['heritage', 'same_area'],
      ['manaslu', 'popular'],
    ]);
  });

  it('does not bundle two ways of getting to the same place', () => {
    const ranked = rankBundleCandidates(flightToPokhara, [busToPokhara, paragliding], none);
    expect(ranked.map((r) => r.item.id)).toEqual(['para']);
  });

  it('lets real co-bookings outrank every rule', () => {
    const coBookings = new Map([['chitwan', 2]]);
    const ranked = rankBundleCandidates(flightToPokhara, [paragliding, chitwan], coBookings);
    expect(ranked[0]).toMatchObject({ item: chitwan, reason: 'bought_together' });
  });

  it('keeps bundles varied: at most two picks per category', () => {
    const adventures = ['Rafting', 'Zipline', 'Canyoning', 'Kayaking'].map((t, i) =>
      p(`adv-${i}`, ServiceCategory.ADVENTURE, 'Pokhara, Nepal', t),
    );
    const ranked = rankBundleCandidates(flightToPokhara, [...adventures, pokharaHotel], none, 4);
    expect(ranked.filter((r) => r.item.category === ServiceCategory.ADVENTURE)).toHaveLength(2);
    expect(ranked.map((r) => r.item.id)).toContain('hotel');
  });

  it('matches activities on word boundaries only', () => {
    const craft = p('craft', ServiceCategory.SPIRITUAL_CULTURAL, 'Kathmandu Valley, Nepal', 'Handicraft Workshop');
    const rafting = p('raft', ServiceCategory.ADVENTURE, 'Kathmandu Valley, Nepal', 'Trishuli Rafting');
    const moreRafting = p('raft2', ServiceCategory.ADVENTURE, 'Kathmandu Valley, Nepal', 'Bhote Koshi Rafting');
    const ranked = rankBundleCandidates(heritage, [craft, rafting, moreRafting], none);
    // "Handicraft" is not rafting, but a second rafting trip is a repeat.
    expect(ranked.map((r) => r.item.id).sort()).toEqual(['craft', 'raft2']);
  });

  it('never includes the product itself', () => {
    expect(rankBundleCandidates(paragliding, [paragliding], none)).toEqual([]);
  });
});
