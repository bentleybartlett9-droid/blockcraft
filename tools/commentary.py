#!/usr/bin/env python3
"""Builds every spoken line: the cricket commentary (cricket/sounds/calls.bin and .json) and the umpires in the other sports (sports/calls/).
The voice maker is Chatterbox (MIT, https://github.com/resemble-ai/chatterbox), reading in the voices of two Australian speakers, p374 and p326, from the VCTK corpus (CC BY 4.0). Each take is listened to with Whisper and done again if the words come out wrong.
  python3 tools/commentary.py list
  python3 tools/commentary.py record <chatterbox folder> <caller.wav> <expert.wav> <whisper folder> <work folder> <part> <parts>
  python3 tools/commentary.py pack <work folder>"""
import sys, os, json, hashlib, subprocess, re
# kind: (how excited 0 to 3, lines). A line that starts with > is the expert, everything else is the caller.
SHOT = {'straight': 'down the ground', 'drive': 'through the covers', 'cut': 'behind point', 'pull': 'through square leg', 'flick': 'through midwicket'}
L = {
 'hello': (1, ['Welcome along! A cracking day for cricket.', 'Hello everyone, and welcome. The players are out in the middle.', "G'day and welcome. Grab a seat, this should be a beauty.", 'The umpire is ready, the bowler has the ball. Here we go.', 'Good to have you with us. The crowd is up and about already.']),
 'at.mcg': (1, ['Welcome to the M C G, the biggest stage in Australian cricket.', 'The famous old M C G, and it is filling up nicely.']),
 'at.scg': (1, ['Welcome to the S C G, one of the prettiest grounds of them all.']),
 'at.adelaide': (1, ['Welcome to Adelaide Oval. The old scoreboard is up on the hill, and the sun is out.', 'Adelaide Oval. Is there a better looking ground anywhere?']),
 'at.gabba': (1, ['Welcome to the Gabba. Pace and bounce here in Brisbane.']),
 'at.arena': (1, ['Welcome to the Grand Arena, and what a noise in here!']),
 'at.village': (0, ['Welcome to the village green. Tea and scones at the break.']),
 'at.hobart': (0, ['Welcome to Hobart. There is a bit of a breeze coming off the river.']),
 'at.perth': (1, ['Welcome to Perth. This pitch is quick, so watch your fingers.']),
 'at.eden': (1, ['Welcome to Eden Gardens in Kolkata. You can hardly hear yourself think!']),
 'at.lords': (0, ['Welcome to Lords, the home of cricket.']),
 'at.yard': (0, ['Welcome to the backyard. Over the fence and you go and get it.', 'Backyard cricket today. Mind the windows.']),
 'at.orroroo': (1, ['Welcome to Orroroo! Country cricket at its very best.', 'It is a lovely day here in Orroroo. Keep an eye out for the dogs.']),
 'at.brokenhill': (1, ['Welcome to Memorial Oval, in Broken Hill. Red dirt, blue sky and hot pies.', 'Broken Hill it is. Dry, hot, and ready for a contest.']),
 'who.tarrant': (1, ['And here comes Tarrant. The short king himself!', 'Tarrant is out in the middle. Look at that hair!', 'Tarrant on strike. This could get loud.']),
 'who.louis': (1, ['I do not believe it. There is a French bulldog at the crease. It is Louis!', 'Here is Louis. Four paws, one bat, no fear.', 'Louis takes guard. What a very good boy.']),
 'odd.bat': (0, ['> I have never seen a bat like that before.', '> I am not sure that bat is in the rule book.', '> The umpire is having a good look at that bat. He seems happy enough.']),
 'four': (2, ['Four! That raced away!', 'That is four! Beautifully struck.', 'Beats the field, and that is four!', 'Four runs! No need to run for those.', 'Crunched! Away to the rope for four!', 'Oh, that is a lovely shot! Four!', 'There it goes! That is four more!', 'Finds the gap, and it will run all the way. Four!']),
 **{f'four.{k}': (2, [f'Four! Straight {v}!' if k == 'straight' else f'Four! Lovely shot, {v}!', f'Hammered {v}, and that is four!']) for k, v in SHOT.items()},
 'four.edge': (1, ['Off the edge, and it runs away for four! They all count.', 'That was not quite the plan, but it is four!']),
 'four.sweep': (2, ['Swept away, and swept hard! That is four!']),
 'x.four': (0, ['> Timing, not power. That is how you do it.', '> Give a player like this any width and you are in trouble.', '> The fielder never had a chance.', '> Picked the gap beautifully.', '> You could hear how sweet that was.', '> The bowler will not enjoy seeing that one again.', '> Head still, big swing, job done.']),
 'six': (3, ['Six! That is enormous!', 'That is huge! It is gone all the way! Six!', 'Up, up, and away! Six!', 'Oh, he has got all of that! Six runs!'.replace('he has got', 'they have got'), 'That is into the crowd! Six!', 'Smashed it! That is a massive six!', 'High, and handsome, and six!', 'Goodbye! That one is not coming back! Six!']),
 'six.straight': (3, ['Straight back over the bowler, and it is six!', 'Down the ground, over the rope, six!']),
 'six.leg': (3, ['Pulled away, over the leg side, and it is a big six!', 'Launched over midwicket! Six!']),
 'six.off': (3, ['Over the covers for six! What a shot!', 'Lifted over the off side, and that is six!']),
 'six.big': (3, ['Oh my goodness! That has gone out of the park! Six!', 'That is a monster! I am not sure we will get that ball back!']),
 'six.yard': (2, ['Over the fence! You hit it, you get it!', 'Next door! Someone go and knock!']),
 'x.six': (1, ['> That is as clean as you\'ll ever see.', '> Somebody in the crowd just got a souvenir.', '> Wow. Just wow.', '> Right out of the middle of the bat.', '> When you swing that hard and catch it clean, it only goes one way.', '> I hope they have got a spare ball.', '> The bowler can only stand there and watch.']),
 'one': (0, ['Just the one.', 'They will take a single.', 'Quick single, and that is good running.', 'Worked away for one.', 'One run.']),
 'two': (0, ['They come back for two.', 'Two runs. Good running.', 'Pushed into the gap, and they get a couple.']),
 'three': (1, ['They are going to get three! Great running!', 'Three runs. That is hard work in this heat.']),
 'dot': (0, ['Straight to the fielder. No run.', 'No run there.', 'Nicely bowled. Nothing on offer.', 'Well fielded. No run.', 'Nicely defended.', 'Good ball, good defence.', 'Nothing doing.']),
 'x.dot': (0, ['> The bowler is winning this little battle.', '> Dot balls build pressure. Something has to give.', '> Just be patient. The bad ball will come.', '> Good tight bowling, this.', '> You can feel a big shot coming.']),
 'miss': (1, ['Beaten! What a ball!', 'Past the outside edge!', 'Swing, and a miss!', 'Oh, that did plenty!', 'Played, and missed.']),
 'miss.close': (2, ['Oh! How did that miss the stumps?', 'So close! That just shaved the stumps!', 'That missed by a coat of varnish!']),
 'miss.over': (1, ['Just over the top of the stumps!']),
 'miss.quick': (1, ['Too quick! That was rapid!', 'Whoosh! Straight past the bat!']),
 'miss.spin': (1, ['That turned a mile!', 'Look at that spin!']),
 'x.miss': (0, ['> Not much you can do with a ball like that.', '> Watch it out of the hand, that is the trick.', '> A bit too early on that one, I reckon.', '> That deserved a wicket.', '> Have a look, take a breath, go again.']),
 'wide': (0, ['That is a wide.', 'Too wide, says the umpire. One extra.', 'Way off line, and signalled wide.']),
 'bowled': (3, ['Bowled! Knocked them over!', 'Got it through! Clean bowled!', 'Timber! The stumps are everywhere!', 'Oh, bowled! What a delivery!', 'Through the gate, and bowled!']),
 'playedon': (2, ['Dragged on! It has come off the bat and hit the stumps!', 'Off the bat, onto the stumps. How unlucky is that?']),
 'hitwicket': (2, ['Oh no! The bat has hit the stumps! Hit wicket!']),
 'caught': (3, ['In the air, and taken! Out!', 'Up it goes. Is he under it? Yes! Caught!'.replace('Is he', 'Is someone'), 'Caught! What a good catch!', 'Straight down the throat of the fielder! Out!', 'That is hit in the air, and that is the end of that! Caught!']),
 'behind': (3, ['Edged, and taken! The keeper has got it!', 'There is a nick, and the keeper makes no mistake! Out!']),
 'runout': (3, ['Direct hit! That is run out!', 'Run out! There was never a run in it!']),
 'stumped': (3, ['Stumped! Quick as a flash behind the stumps!', 'Down the pitch, missed it, and stumped!']),
 'x.out': (0, ['> Big moment, that.', '> That is a long walk back.', '> The bowler had been setting that up for a while.', '> Just what the fielding side needed.', '> Listen to that crowd.', '> You cannot switch off, not even for one ball.', '> They will be kicking themselves over that shot.']),
 'got.x': (2, ['You beauty! That is a big wicket for you!', 'You got them! Brilliant bowling!', 'What a ball! That is all your own work!']),
 'hattrick': (3, ['It is a hat trick! Three in three! Unbelievable scenes!']),
 'fifty': (2, ['That is fifty! What an innings this has been!', 'Raise the bat! That is a brilliant half century!']),
 'hundred': (3, ['That is a hundred! Take a bow! What a knock!', 'A century! The whole ground is on its feet!']),
 'more': (2, ['One hundred and fifty! This is extraordinary batting!', 'Another milestone! They just cannot get this batter out!']),
 'x.fifty': (0, ['> Great concentration. Now go on and make it a big one.', '> That has been a pleasure to watch.']),
 'double': (3, ['Two hundred! A double century! I have never seen anything like it!']),
 'x.bag': (0, ['> Security! Can somebody please grab him?', '> I have got no words for this one.', '> The umpire has given up and sat down.']),
 'dog.1': (2, ['Hang on, there is a dog on the ground! It is Rico time!', 'Here he comes! Rico is loose! It is Rico time!', 'Stop the game! It is Rico time!']),
 'dog.2': (3, ['It is Rover and Rico time! Two dogs on the field!']),
 'dog.3': (3, ['Rover, Rico and Gloria time! All three of them! You won\'t see this at Lords!']),
 'x.dog': (0, ['> Good luck catching that one.', '> Best fielder we have seen all day.', '> He has got the crowd going more than the cricket has.']),
 'over': (0, ['That is the end of the over.', 'And that is the over.', 'That is the end of another over.']),
 'x.over': (0, ['> The fielders are changing over. A chance to think.', '> Good over, that. Plenty in it for everyone.', '> I would have a look at the field before the next one.']),
 'newbat': (0, ['A new batter comes out to the middle.', 'Here comes the next batter.']),
 'bowl.quick': (0, ['Here is the quick bowler. Long run, plenty of pace.', 'A fast bowler, coming in off a long run.']),
 'bowl.pace': (0, ['A change of bowling. Medium pace now.', 'Swing and seam from this end.']),
 'bowl.spin': (0, ['Spin from this end now.', 'Here is the spinner. Watch it turn.', 'A change of pace. Here comes the spinner.']),
 'round': (0, ['He is coming round the wicket.'.replace('He is', 'Now'),]),
 'idle': (0, ['> Not a cloud in the sky. What a place to watch cricket.', '> Somebody in the stand is on their third pie.', '> The pitch looks good. There are runs in it.', '> That grass looks magnificent.', '> Fielders on their toes now.', '> I had a bat once. My brother broke it.', '> You have to love this game.']),
 'rain': (0, ['Here comes the rain, and the covers are coming on.']),
 'light': (0, ['The umpires are having a look at the light. It is getting pretty dark out there.']),
 'covers.off': (0, ['The covers are coming off, and we are ready to go again.']),
 'louis.time': (2, ['It is Louis time! There is a French bulldog on the ground!', 'Louis is loose! Here he comes! It is Louis time!']),
 'x.louis': (0, ['> He has pinched a ball, and he is not giving it back.', '> Look at those ears go.']),
 'field': (0, ['There is a change in the field. They have worked out where the runs are coming from.', 'The captain is moving a fielder.', 'A little tweak to the field here.']),
 'x.learn': (0, ['> The bowler has worked this batter out.', '> They have done their homework.', '> Same trick again. Why would you stop?']),
 'x.close': (1, ['> This is getting very tight.', '> I can hardly watch.', '> One big hit changes everything here.']),
 'last': (2, ['This is the last ball! Everybody is up!']),
 'win': (3, ['That is it! They have won it! What a game!', 'It is all over, and what a win that is!']),
 'lose': (1, ['And that is the game. Bad luck today, but well played.', 'It is all over. Not your day, but they gave it everything.'.replace('they gave', 'you gave')]),
 'tie': (2, ['It is a tie! You cannot split them!']),
 'champ': (3, ['Champions! They have done it! Lift the trophy!']),
 'innings': (0, ['And that is the end of the innings.']),
 'allout': (1, ['And that is all out!']),
 'chase': (1, ['The chase is on.']),
 'catch': (2, ['That is taken!', 'Great hands!', 'Got it! What a grab!', 'Safe as a bank.']), 'drop': (1, ['Oh no, that is a drop!', 'They have dropped it!', 'It has gone through the hands.']),
 'spot': (1, ['Right on the spot!', 'You could not place it any better.']), 'gate': (2, ['Through the gate! Lovely placement.']),
 'again': (0, ['Let us have another look at that.', 'Watch this again.']),
 'fast.140': (1, ['That was up around one hundred and forty!', 'A hundred and forty, that one!']), 'fast.145': (1, ['That was rapid! Up around one hundred and forty five!']), 'fast.150': (2, ['Wow, one hundred and fifty! That is serious pace!']),
}
# Whole sentences for anything with a number in it: numbers glued into the middle of a line are what makes a voice sound like a machine.
def words(n):
    a = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(); t = 'x x twenty thirty forty fifty sixty seventy eighty ninety'.split()
    if n < 20: return a[n]
    if n < 100: return t[n // 10] + (' ' + a[n % 10] if n % 10 else '')
    return ('one' if n < 200 else 'two') + ' hundred' + (' and ' + words(n % 100) if n % 100 else '')
for n in range(1, 61): L[f'need.{n}'] = (1, [[f'They need {words(n)} more.', f'{words(n).capitalize()} more to win.', f'So, {words(n)} to get.', f'They still want {words(n)}.'][n % 4].replace(' one more', ' just one more')])
for n in (5, 6, 10, 12, 15, 18, 20, 24, 30, 36, 42, 48, 54, 60): L[f'left.{n}'] = (0, [f'{words(n).capitalize()} balls left.'])
for n in range(1, 10): L[f'down.{n}'] = (0, [f'{words(n).capitalize()} wicket{"s" if n > 1 else ""} down.'])
for n in (50, 100, 150, 200, 250): L[f'team.{n}'] = (1, [f'And that is {words(n)} up for the team.'])
# Nobody says "that is" or "do not" out loud at the cricket.
EASY = [(r"\bIt is (?=(?:Rico|Rover|Louis))", "It's "), (r"\b(That|It|There|What|Here|He) (?:is|has)(?= [a-z])", r"\1's"), (r"\b(that|it|there|what|he) is(?= [a-z])", r"\1's"), (r"\b(They|You|I|they|you) have(?= (?:won|got|done|dropped|never|all))", r"\1've"), (r"\b(You|They|They|it) will(?= )", r"\1'll"), (r"\bI am\b", "I'm"), (r"\b(do|does|did|was|could|would|had)n? not\b", r"\1n't"), (r"\bwill not\b", "won't"), (r"\b[Cc]annot\b", "can't"), (r"\bcan not\b", "can't"), (r"\bLet us\b", "Let's"), (r"\bThey are\b", "They're"), (r"\bthey are\b", "they're")]
def easy(t):
    for a, b in EASY: t = re.sub(a, b, t)
    return t
# The umpires and callers in the other sports. The key is what the game shows; the value is how it is said. (how excited, {shown: said})
PT = ['Love', '15', '30', '40']; SP = ['love', 'fifteen', 'thirty', 'forty']
U = {
 'tennis': (0.5, {**{f'{PT[a]}, {PT[b].lower()}': f'{SP[a].capitalize()}, {SP[b]}.' for a in range(4) for b in range(4) if a != b}, '30, 40': 'Thirty... forty.', '15 all': 'Fifteen all.', '30 all': 'Thirty all.', 'Deuce': 'Deuce.', 'Advantage': 'Advantage.', 'Game': 'Game!', 'Game and set': 'Game, and set!', 'Game, set and match': 'Game, set, and match!', 'Out': 'Out!', 'Fault': 'Fault!', 'Double fault': 'Double fault.', 'Let': 'Let.'}),
 'baseball': (2, {'Strike one': 'Strike one!', 'Strike two': 'Strike two!', 'Strike three': 'Strike three!', 'Out': "He's out!", 'Ball': 'Ball.', 'Ball four': 'Ball four. Take your base.', 'Foul': 'Foul ball!', 'Home run': 'Home run! That ball is gone!', 'Grand slam': 'Grand slam! Unbelievable!', 'Double play': 'Double play! Got them both!', 'Single': 'Base hit!', 'Double': "That's a double!", 'Triple': "All the way to third! That's a triple!", 'Ball game': "And that's the ball game.", 'You win': 'You win!'}),
 'tabletennis': (0.5, {**{f'{"Love" if not a else a}, {b or "love"}': f'{(words(a) if a else "love").capitalize()}, {words(b) if b else "love"}.' for a in range(11) for b in range(11) if a != b}, **{f'{a} all': f'{words(a).capitalize()} all.' for a in range(1, 10)}, '5, 2': 'Five. Two.', '5, 6': 'Five... six.', '10, 6': 'Ten... six.', '10, 7': 'Ten... seven.', 'Deuce': 'Deuce.', 'Advantage': 'Advantage.', 'Game': 'Game!', 'Game and match': 'Game, and match!', 'Let': 'Let.'}),
 'darts': (1, {**{str(n): f'{words(n).capitalize()}{"!" if n >= 100 else "."}' for n in range(1, 180)}, '0': 'No score.', 'One hundred and eighty': 'One hundred, and, eighty!', 'Bust': 'Bust!', 'Game shot': 'Game shot!', 'You win': 'You win!', "you're up": "You're up."}),
 'bowls': (1, {**{f'{n} shot{"s" if n > 1 else ""}': f'{words(n).capitalize()} shot{"s" if n > 1 else ""}.' for n in range(1, 5)}, **{f'{n} shot{"s" if n > 1 else ""} to you': f'{words(n).capitalize()} shot{"s" if n > 1 else ""} to you!' for n in range(1, 5)}, 'Nobody scores': 'Nobody scores.', 'Good luck': 'Good luck, bowlers.', 'Last end': 'Last end.', 'One more end': 'All square. One more end.', 'Shot': "That's the shot!", 'What a bowl': 'Oh, what a bowl!', 'Turned it round': 'That has turned it around!', 'Smashed it': 'Smashed it!', 'Touch': 'It touched the jack!', 'In the ditch': 'In the ditch.', 'Bullseye': 'Bullseye!', 'Cleared': 'Cleared the lot!', 'Through': 'Through the gate!', 'You win': 'You win! Well bowled.', 'Match over': "And that's the match.", 'All done': "That's all your bowls.", "you're up": "You're up."}),
}
HOW = {'M C G': 'M.C.G.', 'S C G': 'S.C.G.', 'Orroroo': 'Orra-roo'} # how to spell it so the voice says it properly
# The headset shop's copy has no real grounds in it, so these are said there instead. tools/store.py puts them in.
SHOP = {
 'at.mcg': (1, ['Welcome to the Great Southern, the biggest stage in the country.', 'The famous old Great Southern, and it is filling up nicely.']),
 'at.scg': (1, ['Welcome to the Harbour Ground, one of the prettiest grounds of them all.']),
 'at.adelaide': (1, ['Welcome to Cathedral Oval. The old scoreboard is up on the hill, and the sun is out.']),
 'at.gabba': (1, ['Welcome to the Furnace. Pace and bounce here today.']),
 'at.hobart': (0, ['Welcome to River Oval. There is a bit of a breeze coming off the water.']),
 'at.perth': (1, ['Welcome to the Cauldron. This pitch is quick, so watch your fingers.']),
 'at.eden': (1, ['Welcome to the Garden of Noise. You can hardly hear yourself think!']),
 'at.lords': (0, ['Welcome to the Old Slope. Mind the hill, it runs right across the ground.']),
 'dog.3': (3, ['Rover, Rico and Gloria time! All three of them! You won\'t see this anywhere else!']),
}
def clips(): # which file, key, what the screen says, what the voice is given, who says it, how excited
    for k, (e, ls) in L.items():
        for t in ls: x = t.startswith('> '); t = easy(t[2:] if x else t); yield 'cricket', k, t, t, 'x' if x else 'c', min(e, 1) if x else e
    for k, (e, ls) in SHOP.items():
        for t in ls: t = easy(t); yield 'shop', k, t, t, 'c', e
    for g, (e, m) in U.items():
        for k, t in m.items(): yield g, re.sub(r"[^a-z0-9' ]", '', k.lower()), k, t, 'c' if g in ('baseball', 'darts') else 'x', e
FEEL = {'c': {0: (.5, .5), .5: (.55, .45), 1: (.65, .42), 2: (.85, .37), 3: (1.0, .33)}, 'x': {0: (.5, .5), .5: (.55, .5), 1: (.65, .45)}} # (how much feeling, how closely it keeps to the pace of the sample)
MIC = 'highpass=f=85,acompressor=threshold=-20dB:ratio=2:attack=12:release=160:makeup=1.5,equalizer=f=3000:t=q:w=1:g=1.5,alimiter=limit=0.89' # a good microphone in a quiet box
def name(work, said, who, e): return os.path.join(work, hashlib.md5(f'{said}|{who}|{e}|1'.encode()).hexdigest()[:14])
NUM = {words(n): str(n) for n in range(180, -1, -1)}
def plain(t):
    t = re.sub(r"[^a-z0-9 ]", '', t.lower().replace('-', ' ').replace('.', '' if re.search(r'\b[A-Z]\.[A-Z]\.', t) else ' '))
    return ' '.join(' '.join(words(int(w)) if w.isdigit() and int(w) < 1000 else w for w in t.split()).replace('orra roo', 'orroroo').split())
def record(models, refs, whisper, work, part, parts):
    import torch, librosa, difflib, numpy as np, soundfile as sf, sherpa_onnx as so; from chatterbox.tts import ChatterboxTTS
    torch.set_num_threads(max(1, os.cpu_count() // parts)); m = ChatterboxTTS.from_local(models, 'cpu'); m.DEC_COND_LEN = 5 * 24000; conds = {}
    for w, f in refs.items(): m.prepare_conditionals(f, exaggeration=.5); conds[w] = m.conds
    s3 = m.s3gen.inference; m.s3gen.inference = lambda *a, **k: s3(*a, n_cfm_timesteps=8, **k)
    W = whisper + '/base.en-'; R = so.OfflineRecognizer.from_whisper(encoder=W + 'encoder.int8.onnx', decoder=W + 'decoder.int8.onnx', tokens=W + 'tokens.txt', num_threads=2)
    def heard(x):
        y = librosa.resample(x, orig_sr=m.sr, target_sr=16000); s = R.create_stream(); s.accept_waveform(16000, np.concatenate([np.zeros(4000, np.float32), y, np.zeros(8000, np.float32)])); R.decode_stream(s); return s.result.text
    todo = list({name(work, said, w, e): (said, w, e) for _, _, _, said, w, e in clips()}.items())
    for i, (f, (said, w, e)) in enumerate(todo):
        if i % parts != part or os.path.exists(f + '.wav'): continue
        say = said; best = None
        for a, b in HOW.items(): say = say.replace(a, b)
        for go in range(4): # a take can stumble, so listen back and try again if the words are not right
            torch.manual_seed(100 * go + i); m.conds = conds[w]; ex, cf = FEEL[w][e]; x = m.generate(say, exaggeration=ex * (1 - .12 * go), cfg_weight=cf, temperature=.75)[0].numpy(); env = np.convolve(np.abs(x), np.ones(480) / 480, 'same'); on = np.flatnonzero(env > .035 * env.max())
            x = x[max(0, on[0] - 720):on[-1] + 2400]; t = heard(x); q = difflib.SequenceMatcher(None, plain(said), plain(t)).ratio(); n = len(plain(said).split()); long = len(x) / m.sr / (.5 + .36 * n); q -= max(0, long - 1.25) * .3 # dawdling, or rambling on after the end
            if best is None or q > best[0]: best = (q, x, t)
            if q > (.93 if n > 2 else .8): break
        q, x, t = best; k = 120; x = x.copy(); x[:k] *= np.linspace(0, 1, k); x[-1200:] *= np.linspace(1, 0, 1200); sf.write(f + '.part.wav', x, m.sr); os.replace(f + '.part.wav', f + '.wav'); print(f'{q:.2f}|{go + 1}|{len(x) / m.sr:.1f}|{e}{w}|{said}|{t.strip()}', flush=True)
def pack(work, only=()):
    from concurrent.futures import ThreadPoolExecutor
    def small(c):
        f = name(work, *c[3:]); out = f + '.ogg'
        if not os.path.exists(out): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f + '.wav', '-af', f'loudnorm=I=-17:TP=-2:LRA=11,aresample=24000,{MIC}', '-ac', '1', '-ar', '24000', '-c:a', 'libopus', '-b:a', '40k', '-application', 'audio', out], check=True)
        return open(out, 'rb').read()
    for g in only or ('cricket', *U):
        cs = [c for c in clips() if c[0] == g]; at = 0; idx = {}; where = 'cricket/sounds/calls' if g == 'cricket' else 'tools/shop' if g == 'shop' else f'sports/calls/{g}'; os.makedirs(os.path.dirname(where), exist_ok=True)
        with ThreadPoolExecutor(4) as pool, open(where + '.bin', 'wb') as out:
            for c, d in zip(cs, pool.map(small, cs)): out.write(d); idx.setdefault(c[1], []).append([at, len(d), c[2]]); at += len(d)
        json.dump(idx, open(where + '.json', 'w'), separators=(',', ':')); print(g, len(cs), 'clips', at // 1024, 'KB')
if __name__ == '__main__':
    if sys.argv[1] == 'list': [print(*c, sep=' | ') for c in clips()]
    elif sys.argv[1] == 'left': print(*(' | '.join(map(str, c)) for c in clips() if c[0] in sys.argv[3:] and not os.path.exists(name(sys.argv[2], *c[3:]) + '.wav')), sep='\n')
    elif sys.argv[1] == 'pack': pack(sys.argv[2], sys.argv[3:])
    else: record(sys.argv[2], {'c': sys.argv[3], 'x': sys.argv[4]}, sys.argv[5], sys.argv[6], int(sys.argv[7]), int(sys.argv[8]))
