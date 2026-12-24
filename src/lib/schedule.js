// Match-day schedule, from "Indus Premier League 2026 - Schedule & Rules.xlsx" plus the organisers' run of show.
// Edit here to change what the Schedule page shows.

export const VENUE = {
  name: 'Tiger Play',
  area: 'Lokhandwala, Andheri West, Mumbai',
  query: 'Tiger Play Lokhandwala, Andheri West, Mumbai',
  hours: '3:00 pm to 10:30 pm'
};
export const mapsEmbed = `https://www.google.com/maps?q=${encodeURIComponent(VENUE.query)}&output=embed`;
export const mapsDirections = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(VENUE.query)}`;
export const mapsOpen = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(VENUE.query)}`;

// Team numbers used in the schedule (Group A = 1-4, Group B = 5-8).
export const SCHEDULE_TEAMS = [
  { no: 1, name: 'Purple RockStarz', short: 'Purple', color: '#7442E0', ink: '#FFFFFF' },
  { no: 2, name: 'Magenta Marvels', short: 'Magenta', color: '#C2185B', ink: '#FFFFFF' },
  { no: 3, name: 'Orange Titans', short: 'Orange', color: '#FF6B00', ink: '#141414' },
  { no: 4, name: 'Golden Reincarnations', short: 'Golden', color: '#E0B23A', ink: '#141414' },
  { no: 5, name: 'Bleed Blue', short: 'Bleed Blue', color: '#2457D6', ink: '#FFFFFF' },
  { no: 6, name: 'Black Pirates', short: 'Black Pirates', color: '#0A0A0A', ink: '#FFFFFF' },
  { no: 7, name: 'Red Devils', short: 'Red Devils', color: '#D32F2F', ink: '#FFFFFF' },
  { no: 8, name: 'White Knights', short: 'White', color: '#F7F7F5', ink: '#141414' }
];

// m(no, teamA, teamB, turf, thirdUmpire): team numbers, or text for women's teams and knockout places.
const m = (no, a, b, turf, third = null) => ({ no, a, b, turf, third });

// Time slots. `rest` lists the teams resting in that slot.
export const SLOTS = {
  '15:30': { kind: 'group', rest: [3, 4, 7, 8], matches: [m(1, 1, 5, 1, 'Omkar Naik'), m(2, 2, 6, 2, 'Ankit Sharma')] },
  '16:10': { kind: 'group', rest: [1, 2, 5, 6], matches: [m(3, 3, 7, 1, 'Sahil Shirodkar'), m(4, 4, 8, 2, 'Dakshat Vardekar')] },
  '16:45': { kind: 'group', rest: [3, 4, 7, 8], matches: [m(5, 1, 6, 1, 'Hrishikesh Gopale'), m(6, 2, 5, 2, 'Vaibhav Singh')] },
  '17:20': { kind: 'group', rest: [1, 2, 5, 6], matches: [m(7, 3, 8, 1, 'Sahil Shirodkar'), m(8, 4, 7, 2, 'Dakshat Vardekar')] },
  '17:55': { kind: 'group', rest: [3, 4, 5, 6], matches: [m(9, 1, 7, 2, 'Omkar Naik'), m(10, 2, 8, 1, 'Ankit Sharma')] },
  '18:30': { kind: 'group', rest: [1, 2, 7, 8], matches: [m(11, 3, 5, 2, 'Sunmay Agharkar'), m(12, 4, 6, 1, 'Vaibhav Sawant')] },
  '19:05': { kind: 'group', rest: [3, 4, 5, 6], matches: [m(13, 1, 8, 2, 'Hrishikesh Gopale'), m(14, 2, 7, 1, 'Vaibhav Singh')] },
  '19:40': { kind: 'group', rest: [1, 2, 7, 8], matches: [m(15, 3, 6, 2, 'Sunmay Agharkar'), m(16, 4, 5, 1, 'Vaibhav Sawant')] },
  '20:15': { kind: 'awards', matches: [m(17, 'Group A women', 'Group B women', 2)], turf1: ['Man of the Match awards', 'All 16 league matches'], note: 'Men rest' },
  '20:45': { kind: 'knockout', matches: [m(18, 'League 1st', 'League 4th', 1), m(19, 'League 2nd', 'League 3rd', 2)], note: '4 teams knocked out' },
  '21:20': { kind: 'knockout', matches: [m(20, 'Winner semi-final 1', 'Winner semi-final 2', 1)], turf2: ['', 'Turf free'], note: 'Champion decided' }
};

export const STAGES = [
  { id: 'opening', short: 'Opening', title: 'Opening Ceremony', start: '15:00', end: '15:30', meta: 'All 8 teams', color: '#E0B23A', ink: '#141414', label: '#7A5A00', icon: 'camera',
    lead: 'Report at the turf by 3:00 pm. We set the stage before a ball is bowled.',
    activities: [
      ["Captains' photo shoot", 'All 8 captains with the championship trophy.'],
      ['Team photo sessions', 'Each team in its colours, one after another.'],
      ['The tournament photo', 'One picture with every team together.'],
      ['Warm up and gear up', 'Stretch, pads on, ready for the first ball.']
    ] },
  { id: 'female-round', short: 'Female Round', title: 'Female Round', start: '15:30', end: '16:45', meta: 'Matches 1–4', color: '#C2185B', ink: '#FFFFFF', label: '#A3134B', icon: 'female', slots: ['15:30', '16:10'],
    lead: "Every team's first match. Women open the batting and bowl the first over." },
  { id: 'league', short: 'League', title: 'League Matches', start: '16:45', end: '19:05', meta: 'Matches 5–12', color: '#2B50E8', ink: '#FFFFFF', label: '#1C38B0', icon: 'bat', slots: ['16:45', '17:20', '17:55', '18:30'],
    lead: 'Group A takes on Group B. Win 2 points, tie 1, loss 0.' },
  { id: 'climax', short: 'Climax', title: 'Climax Stage', start: '19:05', end: '20:15', meta: 'Matches 13–16', color: '#FF6B00', ink: '#141414', label: '#B34A00', icon: 'flame', slots: ['19:05', '19:40'],
    lead: "Every team's last league match. The top 4 are decided right here; net run rate settles any tie." },
  { id: 'league-awards', short: 'League Awards', title: 'League Stage Award Ceremony', start: '20:15', end: '20:45', meta: '16 awards', color: '#7442E0', ink: '#FFFFFF', label: '#5A2FC0', icon: 'medal', slots: ['20:15'],
    lead: 'Man of the Match awards for each of the 16 league matches. The women play their friendly on Turf 2.',
    note: "Women's friendly (Match 17): Group A women form team 1 and Group B women form team 2, each with a woman as captain. In both innings 4 men field only, one from each main team. Only women bat and bowl." },
  { id: 'knockouts', short: 'Knockouts', title: 'Knockout Stage', start: '20:45', end: '22:00', meta: 'Semis + Final', color: '#141414', ink: '#FFFFFF', label: 'var(--ink)', icon: 'bracket', slots: ['20:45', '21:20'],
    lead: '1st plays 4th and 2nd plays 3rd. Winners meet in the final. Ties go to a Super Over.' },
  { id: 'closing', short: 'Closing', title: 'Closing Ceremony', start: '22:00', end: '22:30', meta: 'Tournament awards', color: '#FFD66B', ink: '#141414', label: '#7A5A00', icon: 'trophy', closing: true,
    lead: 'The best of the tournament, then the medals and trophies.' }
];

export const AWARDS = [
  ['MVP of the Tournament', 'Highest score on the scoring app.'],
  ['MVP · Female', 'The standout woman of the tournament.'],
  ['Best Batter', 'Most runs on the scoring app.'],
  ['Best Bowler', 'Most wickets on the scoring app.']
];
export const PODIUM = [
  { place: 3, title: 'Bronze medals', text: 'Losing semi-finalist placed higher in the table', medal: '#D08A4E', block: '#3A2A1E', h: 70 },
  { place: 1, title: 'Gold medals + Championship Trophy', text: 'Champions', medal: '#FFD66B', block: '#4A3C12', h: 130 },
  { place: 2, title: 'Silver medals + Runner-up Trophy', text: 'Runners-up', medal: '#D9DCE1', block: '#2E3136', h: 100 }
];
