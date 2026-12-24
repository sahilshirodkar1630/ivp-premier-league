// Rules shown on the Rules page, from "Indus Premier League 2026 - Schedule & Rules.xlsx".
// Rule text is word for word from the sheet; `key: true` marks a rule highlighted as KEY.
export const RULE_SECTIONS = [
 {
  "id": "auction",
  "title": "Auction",
  "sub": "Squads, bidding and unsold players",
  "color": "#C2185B",
  "ink": "#FFFFFF",
  "icon": "gavel",
  "groups": [
   {
    "title": "Squads",
    "items": [
     {
      "n": 1,
      "t": "All 8 teams must have 7/8 players each.",
      "key": true
     },
     {
      "n": 2,
      "t": "All teams must have a minimum of 1 female player.",
      "key": true
     }
    ]
   },
   {
    "title": "Bidding",
    "items": [
     {
      "n": 3,
      "t": "Base points for all players will start from 10 points",
      "key": true
     },
     {
      "n": 4,
      "t": "Increment till 50 will happen on scale of 10 then till 150 will happen on scale of 20 e.g. 10, 20, 30, 40, 50, 70, 90, 110, 130, 150, 170 & so on",
      "key": true
     },
     {
      "n": 5,
      "t": "In case captain choose to take a bid jump they can take a bid as per defined series. Otherwise also bid will happen based on defined series only.",
      "key": false
     },
     {
      "n": 10,
      "t": "Auctioner will increase the bid as per his/her visibility of interested captain. Any confusion will go in favour of auctioner.",
      "key": false
     }
    ]
   },
   {
    "title": "Unsold players and allotment",
    "items": [
     {
      "n": 6,
      "t": "All unsold players will be reauctioned in round 2. Players unsold in round 2 shall be alloted to the team requiring players based on chits system in round 3.",
      "key": true
     },
     {
      "n": 7,
      "t": "In case multiple team require players and all are left with 10points per player then players will be alloted at base points by chits system.",
      "key": false
     },
     {
      "n": 8,
      "t": "Once 7 teams takes 1 female player each in the auction last female player will be alloted to the 8th team by dedecuting median of all female players.",
      "key": false
     },
     {
      "n": 9,
      "t": "The last male players goes to the team requiring the player at base price.",
      "key": false
     }
    ]
   },
   {
    "title": "Organisers",
    "items": [
     {
      "n": 11,
      "t": "In case of any exceptional circumstance/situations organizers can amend the rules as per best possible on spot solution.",
      "key": false
     }
    ]
   }
  ],
  "high": [
   {
    "big": "7–8",
    "unit": "players per team",
    "text": "Captain included"
   },
   {
    "big": "1 woman",
    "unit": "minimum per team",
    "text": "The last woman is allotted"
   },
   {
    "big": "10",
    "unit": "base points",
    "text": "For every player"
   },
   {
    "big": "Round 2",
    "unit": "for unsold players",
    "text": "Then chits in round 3"
   }
  ]
 },
 {
  "id": "tournament",
  "title": "Tournament",
  "sub": "Format, points, knockouts, awards and kit",
  "color": "#E0B23A",
  "ink": "#141414",
  "icon": "trophy",
  "groups": [
   {
    "title": "Format and points",
    "items": [
     {
      "n": 1,
      "t": "All 8 teams must have 7 players each.",
      "key": true
     },
     {
      "n": 2,
      "t": "Each match will consist of 4 overs each.",
      "key": true
     },
     {
      "n": 3,
      "t": "During league stage each team will play against Four teams of the other group.",
      "key": false
     },
     {
      "n": 4,
      "t": "Points System: Win = 2 points, Loss = 0 points, Tie = 1 point.",
      "key": true
     }
    ]
   },
   {
    "title": "Knockouts",
    "items": [
     {
      "n": 5,
      "t": "The top 4 teams from the league stage will face off in the semi-finals: A1 vs A4 and A2 vs A3.",
      "key": true
     },
     {
      "n": 6,
      "t": "The loser of the semi-finals with a better position in the group table will be awarded 3rd place.",
      "key": false
     },
     {
      "n": 7,
      "t": "In case of a tie in points, the Net Run Rate (NRR) will be used to determine the rankings.",
      "key": true
     },
     {
      "n": 8,
      "t": "If the scores are tied in the semi-finals or final, a Super Over will be played. If the Super Over also ends in a tie, the team with the better group table position and NRR will be declared the winner.",
      "key": true
     }
    ]
   },
   {
    "title": "Women on the field",
    "items": [
     {
      "n": 13,
      "t": "Every team must have at least one female player on the field during every match.",
      "key": true
     },
     {
      "n": 14,
      "t": "If a female player is unavailable, and no substitute is available, the team will have to play one player short.",
      "key": false
     }
    ]
   },
   {
    "title": "Players and substitutes",
    "items": [
     {
      "n": 9,
      "t": "In case of player shortage, a team can field a same-gender player from a non-playing team from other group as a fielding substitute. However, substitutes cannot bat or bowl.",
      "key": false
     },
     {
      "n": 10,
      "t": "If no substitute is available, the team will have to play short of player(s) or take from waiting list player (captain to co-oridnate)",
      "key": false
     },
     {
      "n": 11,
      "t": "During the league stage, the captain must ensure all players get the chance to bat or bowl a fair number of balls.",
      "key": false
     },
     {
      "n": 12,
      "t": "If a player raises a concern with the organizer for not getting a chance in the first three matches, the captain must ensure the player gets an opportunity in the last match, regardless of the team’s position in the table.",
      "key": false
     }
    ]
   },
   {
    "title": "Umpires and match day",
    "items": [
     {
      "n": 15,
      "t": "Each match will have two umpires: a Main Umpire and a Leg Umpire.",
      "key": false
     },
     {
      "n": 16,
      "t": "The Main Umpire will also maintain the score on the app, while the Leg Umpire will monitor line calls.",
      "key": false
     },
     {
      "n": 17,
      "t": "Umpire decisions are final. If the umpires are unsure, they may discuss internally before making a decision.",
      "key": false
     },
     {
      "n": 18,
      "t": "In case of disputes with the umpire's decision, the third umpire will have the final say. The third umpire may also impose penalties (such as runs or balls) if necessary.",
      "key": false
     },
     {
      "n": 19,
      "t": "Due to time constraints, if a team is not ready to play within 5 minutes of the scheduled start time, the opposing team will be granted a walkover if less then 4 players available.",
      "key": true
     },
     {
      "n": 20,
      "t": "If neither team is present, the match will be considered canceled, and neither team will receive points.",
      "key": false
     }
    ]
   },
   {
    "title": "Awards",
    "items": [
     {
      "n": 21,
      "t": "Most Valuable Player (MVP): The player with the highest score as calculated by the scoring app will receive the MVP award.",
      "key": false
     },
     {
      "n": 22,
      "t": "Top Run Scorer (Best Batter): The player with the highest runs, as calculated by the scoring app, will receive the Best Batter award. If the MVP is also the top scorer, the second-highest scorer will receive this award.",
      "key": false
     },
     {
      "n": 23,
      "t": "Top Wicket Taker (Best Bowler): The player with the most wickets, as calculated by the scoring app, will receive the Best Bowler award. If the MVP is also the top wicket taker, the second-highest wicket taker will receive this award.",
      "key": false
     },
     {
      "n": 24,
      "t": "Both teams must ensure the score is recorded on the Scoring App; otherwise, individual scores will not be considered for player awards (Best Batter, Best Bowler, and MVP).",
      "key": true
     }
    ]
   },
   {
    "title": "Kit and equipment",
    "items": [
     {
      "n": 25,
      "t": "All players are required to wear full-length track/sports/casual pants and shoes for safety. The shirt must match the team's color to promote unity.",
      "key": true
     },
     {
      "n": 26,
      "t": "Balls for the tournament will be arranged by organisers. Use of only wooden bat is permissible for all players.",
      "key": true
     }
    ]
   },
   {
    "title": "Replacements",
    "items": [
     {
      "n": 27,
      "t": "If any player backs out before the event, a replacement will be assigned from the waiting list. The first round of allotment will take place on 5th March, and the next round on 10th March.",
      "key": false
     },
     {
      "n": 28,
      "t": "If teams are formed with 7 players each during the auction and later we receive additional male entries that make the waiting list count 8 in total, those 8 waiting list players will be allotted to the teams through a chit system on 11th march.",
      "key": false
     }
    ]
   },
   {
    "title": "Organisers",
    "items": [
     {
      "n": 29,
      "t": "The organizers(Omkar/Sahil) reserve the right to amend the rules in response to exceptional circumstances or situations and will provide the best possible on-the-spot solution.",
      "key": false
     }
    ]
   }
  ],
  "high": [
   {
    "big": "4",
    "unit": "overs a match",
    "text": "One over per bowler"
   },
   {
    "big": "2 · 1 · 0",
    "unit": "points",
    "text": "Win, tie, loss; NRR breaks ties"
   },
   {
    "big": "Top 4",
    "unit": "reach the semis",
    "text": "1st v 4th, 2nd v 3rd"
   },
   {
    "big": "Super Over",
    "unit": "for tied knockouts",
    "text": "Then table position and NRR"
   },
   {
    "big": "1 woman",
    "unit": "always on the field",
    "text": "Or the team plays one short"
   },
   {
    "big": "5 min",
    "unit": "to be ready",
    "text": "Fewer than 4 players = walkover"
   }
  ]
 },
 {
  "id": "match",
  "title": "Match",
  "sub": "Box cricket: bowling, scoring, getting out",
  "color": "#2B50E8",
  "ink": "#FFFFFF",
  "icon": "bat",
  "groups": [
   {
    "title": "Bowling",
    "items": [
     {
      "n": 2,
      "t": "A bowler can bowl only one over per match. Mini overs are not allowed.",
      "key": true
     },
     {
      "n": 3,
      "t": "Only underarm bowling is permitted.",
      "key": true
     },
     {
      "n": 4,
      "t": "Pace bowling is allowed; side-arm or unconventional bowling styles and run-ups from outside the crease box are not permitted. Will be considered no-ball.",
      "key": false
     },
     {
      "n": 5,
      "t": "The bowler must remain completely inside the designated bowling box. Any deviation will result in a no-ball.",
      "key": true
     },
     {
      "n": 10,
      "t": "The bowler’s feet must remain inside the designated box during delivery. Any infraction will result in a no-ball.",
      "key": false
     },
     {
      "n": 27,
      "t": "If a new bowler enters, the umpire must be informed of the one side from which they will bowl. Failure to inform will result in a no-ball until the umpire is notified.",
      "key": false
     }
    ]
   },
   {
    "title": "No-balls and wides",
    "items": [
     {
      "n": 6,
      "t": "If the ball is bowled above the waist of the batter while batter is in batting crease, it will be declared a no-ball. If batter is outside batting crease waist check will not be done.",
      "key": false
     },
     {
      "n": 7,
      "t": "If the ball first bounces outside the boundaries of the pitch, it is considered a no-ball.",
      "key": false
     },
     {
      "n": 8,
      "t": "Any ball that bounces more than once before crossing the batting crease is a no-ball.",
      "key": false
     },
     {
      "n": 9,
      "t": "Full toss ball will be consider valid ball only if its below waist line of batter while batter is in batting crease.",
      "key": false
     },
     {
      "n": 12,
      "t": "A no-ball or wide ball will result in 1 run being awarded to the batting team.",
      "key": false
     },
     {
      "n": 21,
      "t": "If a batter misses the ball and the wicketkeeper catches it before it passes the stumps, it is considered a no-ball, regardless of whether a stumping attempt is made.",
      "key": false
     }
    ]
   },
   {
    "title": "Getting out",
    "items": [
     {
      "n": 14,
      "t": "All legal ways of getting out are applicable except LBW (Leg Before Wicket).",
      "key": true
     },
     {
      "n": 15,
      "t": "If a batter hits the roof directly, they will be declared out. If a no-ball is bowled, the batter remains not out.",
      "key": true
     },
     {
      "n": 16,
      "t": "If the ball directly hits the nets on the left or right of the batter without bouncing, it is not considered out. If the ball bounces off the other nets and then hits the boundary net, the batter will be awarded 4 runs.",
      "key": true
     },
     {
      "n": 17,
      "t": "If the ball strikes any person on the field and the fielder subsequently catches it, the batter shall be considered out. However, if the ball contacts any part of the net before being caught by a fielder, the batter shall not be out",
      "key": true
     },
     {
      "n": 19,
      "t": "A run-out is valid on a no-ball, but the ball will not count.",
      "key": false
     },
     {
      "n": 20,
      "t": "Stumpings are valid on a wide ball, and the ball will not count.",
      "key": false
     }
    ]
   },
   {
    "title": "Scoring",
    "items": [
     {
      "n": 11,
      "t": "A straight six or four is valid, and only these can be scored.",
      "key": true
     },
     {
      "n": 13,
      "t": "Byes, leg-byes, and overthrows are allowed.",
      "key": false
     },
     {
      "n": 18,
      "t": "If the ball strikes directly any person on the field and without hitting side net hits the boundary net, the batter will be awarded 6 runs.",
      "key": false
     }
    ]
   },
   {
    "title": "Fielding",
    "items": [
     {
      "n": 25,
      "t": "All teams must have a keeper from the fielding team for all matches.",
      "key": false
     },
     {
      "n": 26,
      "t": "If there is a change in wicketkeeper, the umpire must be informed beforehand. Failure to do so will result in a no-ball until the umpire is notified.",
      "key": false
     },
     {
      "n": 29,
      "t": "No team may field more than 4 players behind the bowling crease at any time. Failure to comply will result in a no-ball.",
      "key": true
     },
     {
      "n": 30,
      "t": "Only 2 players are allowed to field on the boundary line.",
      "key": true
     }
    ]
   },
   {
    "title": "Batting",
    "items": [
     {
      "n": 22,
      "t": "The batter must stand near the crease before the ball is released by the bowler. Failure to do so will result in the ball being declared dead.",
      "key": false
     },
     {
      "n": 31,
      "t": "Last-man batting or single-wicket batting is not allowed.",
      "key": true
     }
    ]
   },
   {
    "title": "Women in the first match",
    "items": [
     {
      "n": 28,
      "t": "During the first match of the group stage, both teams must send a female player as the opening batter (on strike) and bowler. If a team does not have a female player, one over will be reduced from their batting innings for that match.",
      "key": true
     }
    ]
   },
   {
    "title": "Umpires and appeals",
    "items": [
     {
      "n": 23,
      "t": "Both umpires may take time to discuss and make crucial decisions. The umpire’s decision is final and non-arguable.",
      "key": false
     },
     {
      "n": 24,
      "t": "In case of a dispute, the third umpire will make the final decision.",
      "key": false
     },
     {
      "n": 32,
      "t": "Only the batter, bowler, or captain may make appeals to the umpire.",
      "key": false
     },
     {
      "n": 33,
      "t": "The organizers(Omkar/Sahil) may amend rules based on exceptional circumstances or situations, and decisions will be made for the best possible on-the-spot solutions.",
      "key": false
     }
    ]
   },
   {
    "title": "Team size",
    "items": [
     {
      "n": 1,
      "t": "Each team will consist of 7 players for all matches.",
      "key": false
     }
    ]
   }
  ],
  "high": [
   {
    "big": "7",
    "unit": "a side",
    "text": "Every match"
   },
   {
    "big": "1 over",
    "unit": "per bowler",
    "text": "No mini overs"
   },
   {
    "big": "Underarm",
    "unit": "bowling only",
    "text": "From inside the bowling box"
   },
   {
    "big": "Straight",
    "unit": "4s and 6s only",
    "text": "Byes and overthrows count"
   },
   {
    "big": "No LBW",
    "unit": "",
    "text": "All other dismissals apply"
   },
   {
    "big": "4 + 2",
    "unit": "fielding limit",
    "text": "Max 4 behind the bowling crease, 2 on the boundary"
   }
  ]
 },
 {
  "id": "umpires",
  "title": "Umpires",
  "sub": "Who does what on the field",
  "color": "#141414",
  "ink": "#FFFFFF",
  "icon": "whistle",
  "groups": [
   {
    "title": "Main umpire",
    "items": [
     {
      "n": 1,
      "t": "Manage and record the score on the app. Includes coordinating for toss & setting team on app.",
      "key": true
     },
     {
      "n": 2,
      "t": "Monitor the bowler's action for legality.",
      "key": false
     },
     {
      "n": 3,
      "t": "Ensure the bowler's movement within the bowling crease is correct.",
      "key": false
     },
     {
      "n": 4,
      "t": "Determine if a delivery is a wide.",
      "key": false
     },
     {
      "n": 5,
      "t": "Oversee all legal methods of dismissal.",
      "key": false
     }
    ]
   },
   {
    "title": "Leg umpire",
    "items": [
     {
      "n": 1,
      "t": "Monitor the height of the ball when it reaches the batter.",
      "key": false
     },
     {
      "n": 2,
      "t": "Check the ball's bounce between the half line and the stump line.",
      "key": false
     },
     {
      "n": 3,
      "t": "Observe the movement of the batter and wicketkeeper, particularly for stumping decisions.",
      "key": false
     },
     {
      "n": 4,
      "t": "Watch for any illegal bowling actions.",
      "key": false
     },
     {
      "n": 5,
      "t": "Oversee all legal methods of dismissal.",
      "key": false
     }
    ]
   },
   {
    "title": "Third umpire",
    "items": [
     {
      "n": 1,
      "t": "Assist both the main and leg umpires in making crucial decisions inaccordance to our rules.",
      "key": false
     },
     {
      "n": 2,
      "t": "Resolve any on-field disputes or heated discussions.",
      "key": false
     },
     {
      "n": 3,
      "t": "Make the final decision, with the authority to overturn the main or leg umpire’s call if necessary.",
      "key": true
     },
     {
      "n": 4,
      "t": "Must collect 2 balls before start of match & submit back once match ends.",
      "key": true
     }
    ]
   }
  ],
  "high": [
   {
    "big": "2",
    "unit": "on-field umpires",
    "text": "Main and leg umpire"
   },
   {
    "big": "1",
    "unit": "third umpire",
    "text": "Final say on disputes"
   },
   {
    "big": "App",
    "unit": "scoring",
    "text": "The main umpire keeps score"
   }
  ]
 }
];

// "Out or not out?" calls, shown with the Match rules (plain-English summaries of the match rules).
export const VERDICTS = [
 {
  "v": "OUT",
  "c": "#D32F2F",
  "items": [
   "Ball hits the roof directly (unless it is a no-ball)",
   "Caught after the ball hits a player",
   "Run out on a no-ball (the ball does not count)",
   "Stumped off a wide (the ball does not count)"
  ]
 },
 {
  "v": "NOT OUT",
  "c": "#2E7D32",
  "items": [
   "Caught after the ball touches any net",
   "Ball hits the side net directly, without bouncing",
   "Ball hits the pads: there is no LBW"
  ]
 },
 {
  "v": "NO-BALL",
  "c": "#E0B23A",
  "items": [
   "Keeper takes it before it passes the stumps",
   "Bounces twice before the batting crease",
   "Above the waist while the batter is in the crease",
   "Bowler outside the bowling box"
  ]
 },
 {
  "v": "RUNS",
  "c": "#2B50E8",
  "items": [
   "Hits a player, then the boundary net, no side net: 6",
   "Off the other nets into the boundary net: 4",
   "No-ball or wide: 1 run"
  ]
 }
];

export const ORGANISERS_NOTE = 'The organisers (Omkar and Sahil) can amend any rule on the day for exceptional situations, with the best on-the-spot solution.';
