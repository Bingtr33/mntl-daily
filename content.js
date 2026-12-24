/* MNTL. Daily: every word the app rotates through. Edit freely, one line per item. */

const MOODS = [
  { n: 'Heavy', s: 'Carrying a lot' },
  { n: 'Flat', s: 'Running low' },
  { n: 'Steady', s: 'Holding my own' },
  { n: 'Good', s: 'Something’s moving' },
  { n: 'Flying', s: 'On one today' }
];

const FEELS = ['Proud', 'Tired', 'Anxious', 'Grateful', 'Calm', 'Angry', 'Hopeful', 'Lonely', 'Excited', 'Numb', 'Stretched', 'Loved', 'Restless', 'Brave', 'Sad', 'Relieved'];

const PROMPTS = [
  'What did you do today that you usually skip past?',
  'What did you start before you felt ready?',
  'Who made today easier? Do they know?',
  'What would the you from a year ago notice about today?',
  'What did you handle today that used to throw you?',
  'Where did you hesitate? What was on the other side of it?',
  'What’s one thing you did today just because it was right?',
  'What are you building, even if nobody can see it yet?',
  'What did your body carry you through today?',
  'What made you laugh, or nearly?',
  'What did you say no to? What did that protect?',
  'What did you say yes to before the doubt turned up?',
  'What’s a small thing you’re getting better at?',
  'If today had a title, what would it be?',
  'What are you proud of that you haven’t told anyone?',
  'Who are you becoming? What did they do today?',
  'What took more out of you than people saw?',
  'What would you thank yourself for, if you did that sort of thing?',
  'What did you finish? Half counts.',
  'What’s been loud in your head? Put it down here.',
  'What did you learn the hard way this week?',
  'Where did you show up when it would’ve been easier not to?',
  'What felt light today?',
  'What’s one thing you know now that you didn’t on Monday?',
  'What would you do tomorrow if you knew you couldn’t get it wrong?',
  'Who did you make time for? Who made time for you?',
  'What’s a fear that got a bit smaller lately?',
  'What’s going better than you give it credit for?',
  'What did you do today for the you of next month?',
  'When did you feel most like yourself?',
  'What’s something ordinary you’d miss if it was gone?',
  'What have you been putting off? What’s the first two minutes of it?',
  'What did you let go of today?',
  'What’s a kind thing someone said that stuck?',
  'What’s one place you felt okay today?',
  'What are you ready to stop apologising for?',
  'What took guts, even if it looked small?',
  'What did you notice today that you’d normally walk straight past?',
  'If a mate had your day, what would you tell them?',
  'What’s the next version of you doing differently?',
  'What surprised you about how you handled something?',
  'What gave you energy? What took it?',
  'What’s a promise you kept to yourself?',
  'What part of today would you live again?',
  'What do you need more of this week?',
  'Which thought turned out not to be true?',
  'What have you survived that you once thought you wouldn’t get past?',
  'What’s the bravest thing you did this month?',
  'What’s one honest sentence about today?',
  'What does “moving forward” look like for you right now?',
  'What’s a song, smell or place that did you good lately?',
  'What did you try? How it went doesn’t matter.',
  'Who could you ask twice this week?',
  'What are you closer to than you were in January?',
  'What’s one thing you like about how you treat people?',
  'What would make tomorrow feel like yours?',
  'When did you act first and think later? What happened?',
  'What are you carrying that isn’t yours to carry?',
  'What’s good, right now, in this room?',
  'What did you give today?'
];

/* Said on heavy days, in place of the usual prompt. */
const SOFT_PROMPTS = [
  'What’s one honest sentence about today?',
  'What took more out of you than people saw?',
  'What’s been loud in your head? Put it down here.',
  'If a mate had your day, what would you tell them?',
  'What do you need more of this week?',
  'What’s one place you felt okay today, even for a minute?'
];

const KINDS = { body: 'Body', people: 'People', courage: 'Courage', space: 'Space', kind: 'Kindness' };

/* [kind, move, how long it roughly takes] */
const MOVES = [
  ['people', 'Text someone you haven’t talked to in a month.', '1 min'],
  ['people', 'Ask a mate how they are. Then ask again.', '2 min', 'twice'],
  ['people', 'Ring someone instead of messaging them.', '5 min'],
  ['people', 'Tell someone exactly what you appreciate about them.', '1 min'],
  ['people', 'Reply to the message you’ve been sitting on.', '2 min'],
  ['people', 'Invite someone to do something this week. Name the day.', '1 min'],
  ['people', 'Say hi first to the next person you see.', '1 min'],
  ['people', 'Tell someone what’s up with you. The real version.', '5 min'],
  ['people', 'Ask someone older a question about their life.', '5 min'],
  ['people', 'Send a photo to someone it reminds you of.', '1 min'],
  ['people', 'Ask twice: message the friend who always says “I’m good”.', '2 min', 'twice'],
  ['people', 'Say thanks to someone who never gets thanked.', '1 min'],
  ['body', 'Stand up. Shake your arms out for thirty seconds.', '1 min'],
  ['body', 'Go outside and stand there for two minutes.', '2 min'],
  ['body', 'Walk to the end of the street and back.', '5 min'],
  ['body', 'Put on one song and move to all of it.', '4 min'],
  ['body', 'Drink a full glass of water, slowly.', '1 min'],
  ['body', 'Stretch whatever feels tight.', '3 min'],
  ['body', 'Unclench your jaw. Drop your shoulders. Three slow breaths.', '1 min'],
  ['body', 'Take the stairs, or the long way.', '3 min'],
  ['body', 'Feel some sun or wind on your face.', '2 min'],
  ['body', 'Go for a lap without your phone.', '10 min'],
  ['body', 'Lie on the floor for two minutes. Do nothing.', '2 min'],
  ['body', 'Change your clothes. New outfit, new hour.', '3 min'],
  ['courage', 'Open the thing you’ve been avoiding. Just open it.', '2 min'],
  ['courage', 'Do the first two minutes of the job you keep dodging.', '2 min'],
  ['courage', 'Send the email. The draft is good enough.', '2 min'],
  ['courage', 'Ask for the thing you want.', '3 min'],
  ['courage', 'Say no to one thing you don’t want to do.', '1 min'],
  ['courage', 'Book the appointment you keep forgetting.', '3 min'],
  ['courage', 'Share something you made.', '3 min'],
  ['courage', 'Ask the question you think is stupid.', '1 min'],
  ['courage', 'Write down the scary goal. Real words, on paper.', '2 min'],
  ['courage', 'Make the call before you rehearse it.', '3 min'],
  ['courage', 'Start badly. Ten minutes on the thing, no editing.', '10 min'],
  ['courage', 'Say your idea out loud to one person.', '3 min'],
  ['space', 'Make your bed. Or straighten it. Counts.', '2 min'],
  ['space', 'Clear one surface.', '4 min'],
  ['space', 'Open a window.', '1 min'],
  ['space', 'Delete ten photos you don’t need.', '2 min'],
  ['space', 'Unfollow three accounts that make you feel worse.', '2 min'],
  ['space', 'Put your phone in another room for fifteen minutes.', '15 min'],
  ['space', 'Take out one bag of rubbish.', '3 min'],
  ['space', 'Put away five things.', '3 min'],
  ['space', 'Wash the cup.', '1 min'],
  ['space', 'Set out what you need for tomorrow.', '4 min'],
  ['space', 'Turn off three notifications you never needed.', '2 min'],
  ['space', 'Write tomorrow’s one thing on a bit of paper.', '1 min'],
  ['kind', 'Leave a good review for a small place you like.', '3 min'],
  ['kind', 'Do one job at home nobody asked you to do.', '5 min'],
  ['kind', 'Compliment a stranger. Mean it.', '1 min'],
  ['kind', 'Write a note and leave it where someone will find it.', '3 min'],
  ['kind', 'Let someone go first.', '1 min'],
  ['kind', 'Help someone with something small. No reason needed.', '5 min'],
  ['kind', 'Message someone good luck for the thing they’re nervous about.', '1 min'],
  ['kind', 'Pick up three bits of rubbish that aren’t yours.', '2 min'],
  ['kind', 'Write yourself the text you’d send a mate today.', '2 min'],
  ['kind', 'Share something useful with someone who needs it.', '2 min'],
  ['kind', 'Make someone a cuppa without asking.', '4 min'],
  ['kind', 'Forgive yourself for one small thing. Say it out loud.', '1 min']
];

/* One bigger stretch a week: just past who you are now. */
const EDGES = [
  ['Eat, sit or go somewhere on your own.', 'Your company is enough. Find out.'],
  ['Have the conversation you’ve been putting off.', 'It has been longer in your head than it will be out loud.'],
  ['Go one full evening without your phone.', 'See who turns up.'],
  ['Show someone work you’re not finished with.', 'Done is not the point. Seen is.'],
  ['Learn one thing from scratch and be bad at it.', 'Being new is the brave part.'],
  ['Tell someone what they mean to you, face to face.', 'No screen to hide behind.'],
  ['Go somewhere you’ve never been. Close by counts.', 'New ground, new thoughts.'],
  ['Ask for feedback and only say “thank you”.', 'Take it in. Decide later.'],
  ['Wake up when the first alarm goes. Three days.', 'Move before the thinking starts.'],
  ['Say yes to something you’d normally talk yourself out of.', 'You know the one.'],
  ['Start the thing. Thirty minutes, badly.', 'Bad and started beats perfect and imagined.'],
  ['Ask twice, three times this week.', 'Three people. “How are you?” Then “No, really?”'],
  ['Introduce yourself to someone new.', 'Every person you love was a stranger once.'],
  ['Ask someone for help with something real.', 'Letting people in is a move too.'],
  ['Put your name down for something.', 'A class, a team, a trial, a trip.'],
  ['Give away something you’ve been holding onto.', 'Someone else can use it now.'],
  ['Spend an hour on the dream. Calendar it. Keep it.', 'If it matters, it gets a time.'],
  ['Say the honest answer the next time someone asks how you are.', 'Not “good thanks”.'],
  ['Set one boundary and hold it all week.', 'You’re allowed.'],
  ['Do the thing you’d do if nobody was watching.', 'Mostly, they aren’t.'],
  ['Do one thing this week that’s only for you.', 'Not earned. Just yours.'],
  ['Finish one thing that’s been open for months.', 'Close the tab in your head.'],
  ['Teach someone something you know.', 'You know more than you think.'],
  ['Get up and watch one sunrise.', 'It happens every day without you. Go see.']
];

const LINES = [
  'You don’t have to feel ready. You just have to go.',
  'Small counts. Small is how it all gets built.',
  'Thinking got you here. Moving gets you out.',
  'Two minutes is a start. A start is everything.',
  'You’ve made it through every day so far.',
  'Same you. Moving forward.',
  'Not behind. Just on your own road.',
  'You’re allowed to be proud of a normal day.',
  'Do it scared. It still counts.',
  'The first step doesn’t need to be a good one.',
  'Ask twice. The second time is the real one.',
  'Rest is a move too.',
  'Nobody else can put the full stop on your day.',
  'What you do on a quiet day is who you are.',
  'You are more than your worst thought about yourself.',
  'Doubt talks fast. Move faster.',
  'You can be a work in progress and still be proud.',
  'Tell someone. That’s the whole trick.',
  'Start where you are. It’s the only place there is.',
  'Yesterday’s finished. Good or bad, it’s got a full stop.',
  'You did more today than you’re giving yourself credit for.',
  'Courage is mostly just going before you’re sure.',
  'Let it be easy when it’s easy.',
  'If all you did was get through, you got through.',
  'Done is louder than perfect.',
  'The version of you you’re after is made of days like this.',
  'Someone’s better off because you’re about.',
  'Move first. The feeling catches up.',
  'You don’t need a new year. You’ve got a new minute.',
  'Say the good thing out loud.',
  'It’s okay to carry it slowly.'
];

/* Notification lines. Never guilt, never “you missed”. */
const NUDGE_AM = [
  'Three new challenges are up. Go before you think.',
  'Morning. One small move, then the rest of the day.',
  'Five, four, three, two, one. You know what to do.',
  'Two minutes. That’s the whole ask.',
  'New day, new three. The first one’s quick.'
];
const NUDGE_PM = [
  'Take a moment. What did you do today?',
  'Put the full stop on your day.',
  'Three things you did. Small counts.',
  'How are you? No, really?',
  'Two quiet minutes, just for you.'
];

const LEVELS = ['Still', 'Stirring', 'First step', 'Walking', 'Finding pace', 'Leaning in', 'Jogging', 'Running', 'Second wind', 'Through the wall', 'Long road', 'Clear air', 'Open road', 'Own pace', 'High ground', 'Full stride', 'New ground', 'Long game', 'Home stretch', 'Still moving'];

/* Milestones. k = which count it watches, g = how many, a = artwork. */
const MILES = [
  ['The game', [
    ['x1', 'First win', 'One challenge down.', 'plays', 1, 'edge'],
    ['z1', 'Clean sweep', 'All three in a day.', 'sweeps', 1, 'three'],
    ['z7', 'Seven sweeps', 'Seven days where you cleared the lot.', 'sweeps', 7, 'three'],
    ['z30', 'Thirty sweeps', 'You don’t leave things half done.', 'sweeps', 30, 'three'],
    ['x100', 'Hundred up', 'A hundred challenges beaten.', 'plays', 100],
    ['q1', 'Quicker than a thought', 'Under 300 ms. You weren’t thinking at all.', 'quick', 1, 'arrow'],
    ['o1', 'Beat last week’s you', 'You outscored yourself.', 'beat', 1, 'back'],
    ['v1k', 'Four figures', 'A thousand points.', 'pts', 1000],
    ['v10k', 'Ten thousand', 'Every one of them was a choice.', 'pts', 10000, 'ring12']
  ]],
  ['Out there', [
    ['pc1', 'First postcard', 'Went somewhere. Came back with a story.', 'walks', 1, 'arrow'],
    ['pc7', 'Seven postcards', 'The fridge is filling up.', 'walks', 7],
    ['pc12', 'Every road', 'All twelve places, seen.', 'places', 12, 'ring12'],
    ['pc36', 'Whole collection', 'Every postcard there is.', 'walks', 36],
    ['ck20', 'Honest', 'Twenty check-ins, whatever the answer was.', 'checks', 20]
  ]],
  ['Showing up', [
    ['d1', 'First full stop', 'You showed up. Day one.', 'days', 1],
    ['d3', 'Dot dot dot', 'Three days in. To be continued.', 'days', 3],
    ['d7', 'One week of you', 'Seven days with something to say.', 'days', 7],
    ['d14', 'Fortnight', 'Fourteen days. That’s not luck.', 'days', 14],
    ['d30', 'Thirty full stops', 'A month’s worth of days, noticed.', 'days', 30],
    ['d60', 'Sixty', 'You’ve got evidence now.', 'days', 60],
    ['d100', 'Triple figures', 'A hundred days you didn’t let slide past.', 'days', 100],
    ['d200', 'Two hundred', 'You kept choosing it.', 'days', 200],
    ['d365', 'Full circle', '365 days. A whole year, in your words.', 'days', 365]
  ]],
  ['On a roll', [
    ['r5', 'Rolling', 'Five days in one run.', 'run', 5],
    ['r10', 'Ten deep', 'Ten days in one run.', 'run', 10],
    ['r21', 'It’s a thing now', 'Twenty-one days in one run.', 'run', 21],
    ['r50', 'Steady hands', 'Fifty days in one run.', 'run', 50]
  ]],
  ['Moving', [
    ['m1', 'Moved', 'You went before you thought.', 'moves', 1, 'arrow'],
    ['m10', 'Ten moves', 'Ten times you didn’t wait.', 'moves', 10, 'arrow'],
    ['m25', 'Quicker than doubt', 'Twenty-five moves made.', 'moves', 25, 'arrow'],
    ['m50', 'Fifty starts', 'Fifty times you began.', 'moves', 50, 'arrow'],
    ['m100', 'Move Now.', 'A hundred moves. The thinking can wait.', 'moves', 100, 'arrow'],
    ['k5', 'All-rounder', 'One move of every kind.', 'kinds', 5, 'ring'],
    ['t1', 'Asked twice', 'You asked, then you asked again.', 'twice', 1, 'two'],
    ['p10', 'Reached out', 'Ten moves towards other people.', 'people', 10, 'two']
  ]],
  ['Past the edge', [
    ['e1', 'Out of the circle', 'One stretch, past where you usually stop.', 'edges', 1, 'edge'],
    ['e5', 'New normal', 'Five stretches. Your edge has moved.', 'edges', 5, 'edge'],
    ['e12', 'Who’s this?', 'Twelve stretches. Look how far that is.', 'edges', 12, 'edge']
  ]],
  ['In your words', [
    ['w1', 'A thousand words', 'Worth more than the picture.', 'words', 1000, 'lines'],
    ['w5', 'Five thousand', 'That’s a short story. It’s yours.', 'words', 5000, 'lines'],
    ['w20', 'You wrote a book', 'Twenty thousand words of you.', 'words', 20000, 'lines'],
    ['g10', 'Ten good things', 'Ten things you did, noticed.', 'wins', 10],
    ['g50', 'Fifty good things', 'Turns out there’s a lot.', 'wins', 50],
    ['g200', 'Two hundred good things', 'Read them back on a hard day.', 'wins', 200]
  ]],
  ['The quiet ones', [
    ['h1', 'Showed up heavy', 'You wrote on a heavy day. That’s the hardest one here.', 'heavy', 1, 'drop'],
    ['c1', 'Came back', 'You were away a while. You came back. That’s the whole thing.', 'back', 1, 'back'],
    ['b10', 'Ten quiet moments', 'Ten times you stopped to breathe.', 'breaths', 10, 'ring'],
    ['l1', 'Dear me', 'You wrote to the you who’s coming.', 'letters', 1, 'env'],
    ['l2', 'Signed, past you', 'You opened a letter from before.', 'opened', 1, 'env'],
    ['f12', 'Full range', 'Twelve different feelings, named.', 'feels', 12, 'ring'],
    ['s1', 'Early mover', 'A move made before 8 in the morning.', 'early', 1, 'sun']
  ]]
];

/* Help lines, from the MNTL. brand guide. */
const HELP = {
  NZ: { n: 'New Zealand', e: '111', l: [['1737', 'Call or text, any time, free', '1737', 1]] },
  AU: { n: 'Australia', e: '000', l: [['Lifeline 13 11 14', 'Call, any time', '131114'], ['Kids Helpline 1800 55 1800', 'Call, any time, ages 5 to 25', '1800551800']] },
  US: { n: 'United States', e: '911', l: [['988', 'Call or text, any time', '988', 1]] },
  CA: { n: 'Canada', e: '911', l: [['988', 'Call or text, any time', '988', 1], ['Kids Help Phone 1-800-668-6868', 'Call, any time', '18006686868']] },
  GB: { n: 'United Kingdom', e: '999', l: [['Samaritans 116 123', 'Call, any time, free', '116123'], ['Shout 85258', 'Text SHOUT, any time', '85258', 2]] },
  IE: { n: 'Ireland', e: '112 or 999', l: [['Samaritans 116 123', 'Call, any time, free', '116123']] },
  XX: { n: 'Somewhere else', e: 'your local emergency number', l: [] }
};

/* Checked on this device only, so a hard entry gets care and not confetti. */
const CARE = /\b(kill(ing)? (myself|me)|kms|unalive\w*|suicid\w*|end(ing)? (my|it) (life|all)|end it (tonight|now|for good)|tak(e|ing) my (own )?life|want(ed)? to die|wanna die|wish i (was|were) dead|(rather|better off) (be )?dead|hurt(ing)? myself|harm(ing)? myself|self[- ]?harm\w*|cut(ting)? myself|don['’]?t want to (be here|be alive|live|exist|wake up)|do ?not want to (be here|be alive|live|exist|wake up)|no (point|reason) (in |to )?(living|live|being here)|better off without me|can['’]?t go on|can['’]?t do this any ?more|(abused|abusing|molest\w*|raped|assaulted) me|(was|been|being) (abused|molested|raped|sexually assaulted)|(scared|afraid) (of|to go) home|not safe at home)\b/i;

/* ---------- The daily game ---------- */
/* Warm-up and Push rotate every day. {n} is the target, which gets a little harder as you level up. */
const WARM = [
  { g: 'reflex', t: 'Beat the thought', d: 'Tap the second it turns orange. Average under {n} ms over five goes.' },
  { g: 'hold', t: 'Steady hand', d: 'Hold on for {n} seconds. Don’t let go, don’t drift.' },
  { g: 'good', t: 'Five good things', d: 'Name five good things about right now in {n} seconds.' },
  { g: 'breath', t: 'Three breaths', d: 'Three easy ones. About twenty seconds.' }
];
const PUSH = [
  { g: 'sprint', t: 'Outrun the editor', d: 'Write {n} words in three minutes. No deleting, no fixing.' },
  { g: 'move', t: 'Start the thing', m: 'Do the first five minutes of the job you’ve been dodging.', s: 600, d: 'Started before the clock runs out. Badly is fine.' },
  { g: 'phone', t: 'Phone down', d: 'Leave your phone alone for {n} minutes. It’s watching.' },
  { g: 'move', t: 'Real answer', m: 'Tell one person how you actually are.', s: 900, d: 'Not “good thanks”. The real one, before time’s up.' },
  { g: 'move', t: 'Out the door', m: 'Get outside and walk until you’ve noticed five things you’ve never seen before.', s: 1200, d: 'Five new things. Twenty minutes.' },
  { g: 'sprint', t: 'Empty your head', d: 'Get {n} words out in three minutes. Whatever’s in there.' },
  { g: 'move', t: 'Say it out loud', m: 'Tell someone one thing you’re going to do this week.', s: 600, d: 'Once it’s said, it’s real. Ten minutes.' },
  { g: 'phone', t: 'Off the hook', d: 'Phone face down for {n} minutes. Go be somewhere.' },
  { g: 'move', t: 'Ask twice', m: 'Ask someone how they are. Then ask again.', s: 900, d: 'The second answer is the real one.', twice: 1, k: 'people' }
];
/* On a day someone logs as Heavy, the three turn gentle. Same points, no clock. */
const GENTLE = [
  { g: 'breath', t: 'Three breaths', d: 'That’s all. About twenty seconds.' },
  { g: 'move', t: 'One kind thing', m: 'Do one small kind thing for yourself. Water, a wash, a window open.', d: 'No clock on this one.', k: 'body' },
  { g: 'move', t: 'Let someone in', m: 'Text one person. “Rough day. You about?” is enough.', d: 'No clock. They’d want to know.', k: 'people' }
];

/* Special days, by date and by country. [name, challenge, line for the top of the page] */
const nth = (y, m, wd, n) => { const d = new Date(y, m, 1); return 1 + (wd - d.getDay() + 7) % 7 + (n - 1) * 7; };
function special(key, c) {
  const [y, m, d] = key.split('-').map(Number), md = m * 100 + d, south = c === 'NZ' || c === 'AU', north = ['US', 'CA', 'GB', 'IE'].includes(c);
  if (md === 1224) return ['Christmas Eve', 'Message someone who might be on their own tomorrow.', 'Christmas Eve'];
  if (md === 1225) return ['Christmas Day', 'Step outside for five minutes, away from the noise or the quiet. Then tell someone you’re glad they’re about.', 'Christmas Day'];
  if (md === 1226 && (south || c === 'CA' || c === 'GB')) return ['Boxing Day', 'Thank one person for something that didn’t come wrapped.', 'Boxing Day'];
  if (md === 1231) return ['Last day of the year', 'Name one thing this year didn’t beat you on. Tell someone, or write it down.', 'Last one of the year'];
  if (md === 101) return ['New Year’s Day', 'Skip the big resolution. Do two minutes of the thing, today.', 'New year, same you'];
  if (md === 425 && south) return ['Anzac Day', 'Take one quiet minute for someone who came before you.', 'Anzac Day'];
  if (md === 730) return ['Friendship Day', 'Tell a friend one thing they’ve got you through.', 'Friendship Day'];
  if (md === 1010) return ['World Mental Health Day', 'Ask three people how they are today. Ask each of them twice.', 'World Mental Health Day'];
  if (md === 1113) return ['World Kindness Day', 'Do something kind and don’t tell anyone it was you.', 'World Kindness Day'];
  if (c === 'US' && m === 11 && d === nth(y, 10, 4, 4)) return ['Thanksgiving', 'Thank someone who wouldn’t expect it.', 'Thanksgiving'];
  if (c === 'CA' && m === 10 && d === nth(y, 9, 1, 2)) return ['Thanksgiving', 'Thank someone who wouldn’t expect it.', 'Thanksgiving'];
  if (md === (south ? 621 : 1221) && (south || north)) return ['Shortest day', 'Get outside while there’s light. From here, the days get longer.', 'The shortest day'];
  if (md === (south ? 1222 : 621) && (south || north)) return ['Longest day', 'Use the light. Stay out ten minutes longer than you need to.', 'The longest day'];
  if (d === 1) return ['First of the month', 'Pick one thing to leave behind in last month. Bin it, delete it or say it.', ''];
  return null;
}

/* ---------- What someone's here for ---------- */
/* [id, label, icon, kinds of move it leans towards, starter habits, prompts, toolkit shortcuts] */
const GOALS = [
  ['think', 'Overthink less', 'M7 9a5 5 0 0110 0c0 3-3 3.500-3 6h-4c0-2.500-3-3-3-6zM10 19h4', ['body', 'courage'], [['Do it before I plan it', 1], ['Three slow breaths', 1]], ['What did you do today before your head could argue?', 'Which worry didn’t happen?', 'What’s one thought you can leave on this page?'], ['ownmove', 'breathtool']],
  ['back', 'Back myself more', 'M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z', ['courage'], [['Say one thing I’d usually keep in', 1], ['Write one win', 1]], ['Where did you trust yourself today?', 'What would you do tomorrow if you already believed you could?', 'What did you say or do that took nerve?'], ['ownmove', 'jartool']],
  ['start', 'Start the thing', 'M5 19c1-6 5-12 14-14-2 9-8 13-14 14zM5 19l6-6', ['courage', 'space'], [['Work on the dream', 1], ['Ten minutes, badly', 1]], ['What’s the smallest next bit of the thing?', 'What did you move forward today, even an inch?', 'What are you waiting for permission to start?'], ['focustool', 'ownmove']],
  ['people', 'Feel closer to people', 'M8 11a3 3 0 100-6 3 3 0 000 6zM16.500 11a2.500 2.500 0 100-5 2.500 2.500 0 000 5zM3 19c0-3 2-5 5-5s5 2 5 5M15 14c3 0 5 2 5 5', ['people', 'kind'], [['Message a mate', 1], ['Ask twice', 1]], ['Who crossed your mind today? Did you tell them?', 'When did you feel part of something?', 'Who could use a second “how are you”?'], ['decktool', 'letterstool']],
  ['rough', 'Get through a rough patch', 'M4 14c3 0 3-4 6-4s3 4 6 4 3-2 4-3M4 19c3 0 3-4 6-4s3 4 6 4', ['body', 'people', 'kind'], [['Get outside', 1], ['Tell someone the real answer', 1]], ['What got you through today?', 'Who or what made it one percent easier?', 'What can wait until you’ve got more in the tank?'], ['breathtool', 'help']],
  ['routine', 'Build a routine', 'M5 6h14v14H5zM5 10h14M9 4v4M15 4v4M9 15l2 2 4-4', ['space', 'body'], [['Up with the first alarm', 1], ['Make the bed', 1]], ['Which bit of today do you want to repeat?', 'What made the good bit easy to do?', 'What’s one thing tomorrow morning should start with?'], ['focustool', 'newhabit']],
  ['sleep', 'Wind down at night', 'M19 14a7.500 7.500 0 01-9-9 7.500 7.500 0 109 9z', ['space', 'body'], [['No phone in bed', 1], ['Write it down before bed', 1]], ['What can you put down for the night?', 'What’s finished, even if it isn’t perfect?', 'What was the quietest part of today?'], ['breathtool', 's-note']],
  ['phone', 'Get off my phone', 'M8 3h8v18H8zM11 18h2M4 4l16 16', ['space', 'body', 'people'], [['First hour, no phone', 1], ['Get outside', 1]], ['What did you notice when you looked up today?', 'What were you really after when you picked it up?', 'What did you do with your hands today that wasn’t a screen?'], ['focustool', 'decktool']],
  ['move', 'Move my body more', 'M14 5a1.500 1.500 0 100-3 1.500 1.500 0 000 3zM8 21l3-6-2-4 4-4 3 3 3 1M9 11l-3 3M11 15l4 2 1 4', ['body'], [['Move my body', 1], ['Get outside', 1]], ['What did your body do for you today?', 'Where did you feel best today?', 'What sort of moving actually felt good?'], ['decktool', 'focustool']],
  ['make', 'Make more things', 'M4 20l1-4L16 5l3 3L8 19zM13 8l3 3', ['courage', 'space'], [['Make something small', 1], ['Work on the dream', 1]], ['What did you make, fix or start today?', 'What idea keeps coming back?', 'What would you make if nobody ever saw it?'], ['focustool', 'decktool']],
  ['work', 'Handle school or work', 'M4 8h16v11H4zM9 8V5h6v3M4 13h16', ['space', 'courage'], [['Biggest thing first', 1], ['One proper break', 1]], ['What did you get done that nobody will thank you for?', 'What’s the one thing that matters tomorrow?', 'What can you hand in, hand over or let go?'], ['focustool', 'ownmove']],
  ['good', 'Notice the good stuff', 'M12 20s-7-4.500-7-10a4 4 0 017-2.500A4 4 0 0119 10c0 5.500-7 10-7 10z', ['kind', 'people'], [['Notice one good thing', 1], ['Say thanks out loud', 1]], ['What was good today that didn’t cost anything?', 'What did you nearly miss?', 'Who made today better without knowing it?'], ['jartool', 's-note']]
];

/* ---------- What the app says back, without any AI ---------- */
/* Picked by how someone says they feel. Heavy and Flat days only ever use the soft set. */
const BACK = {
  Proud: ['Good. Stay in that one for a second.', 'You earned that. Say it to someone.'], Tired: ['Tired and still here. That’s plenty for one day.', 'You’ve carried today far enough. Put it down.'], Anxious: ['That’s a lot of noise to walk around with. You still wrote it down.', 'You did today with that in your chest. Notice that.'], Grateful: ['Tell whoever it’s about. Tonight, if you can.', 'That’s worth keeping. It’s in your journal now.'],
  Calm: ['Remember what got you here. You can find it again.', 'Nothing to fix today. Enjoy that.'], Angry: ['Fair enough. Better out on the page than stuck in you.', 'Something mattered to you today. That’s what that is.'], Hopeful: ['Hold onto that. Then do one small thing with it.', 'Good. Give it something to do tomorrow.'], Lonely: ['That’s a hard one to say. One message to one person is enough for tonight.', 'You’re not the only one feeling that tonight. Someone would like to hear from you.'],
  Excited: ['Go with it. Think later.', 'That’s fuel. Use some of it tomorrow.'], Numb: ['You don’t have to feel much to have shown up. You did.', 'Flat is allowed. You still checked in.'], Stretched: ['You can’t hold all of it. What’s one thing that can wait?', 'That’s a lot on. You’re allowed to put one down.'], Loved: ['Let that one in. All the way.', 'Someone’s got you. Don’t forget it.'],
  Restless: ['That energy wants somewhere to go. Give it one small move.', 'Move something. Even just you.'], Brave: ['You went first and thought later. That’s the whole idea.', 'It counted, whatever happened next.'], Sad: ['Sorry today was like that. You don’t have to tidy it up.', 'It’s okay for a day to be sad. You don’t have to sit in it alone.'], Relieved: ['Breathe out. That one’s done.', 'You got to the other side of it.']
};
const BACKM = [
  ['Today was heavy and you still showed up for yourself. That’s enough.', 'You don’t have to turn this into a lesson. You got through it.', 'If someone comes to mind tonight, let them know how you’re going. The real answer.'],
  ['Low days count the same as the good ones. This one’s down.', 'Running low isn’t failing. Rest is a move too.', 'Not much in the tank, and you still wrote. Noted.'],
  ['Steady is underrated. You held it.', 'A normal day, noticed. That’s how it adds up.', 'Nothing flash, still yours. Good.'],
  ['Something moved today. Keep a bit of that for tomorrow.', 'That’s a good one. Don’t rush past it.', 'You’re building something. Today was a brick.'],
  ['What a day. Who are you telling?', 'Bank this one. You’ll want to read it back.', 'That’s what moving feels like.']
];
