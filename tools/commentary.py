#!/usr/bin/env python3
"""Builds the spoken cricket commentary: cricket/sounds/calls.bin (every clip, one after the other, as small ogg files) and calls.json (what each says and where it is).
The voices are Kokoro (Apache 2.0, https://huggingface.co/hexgrad/Kokoro-82M) run with sherpa-onnx.   python3 tools/commentary.py <kokoro folder> <work folder> [part of parts]"""
import sys, os, json, hashlib, subprocess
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
 'x.six': (1, ['> That is as clean as you will ever see.', '> Somebody in the crowd just got a souvenir.', '> Wow. Just wow.', '> Right out of the middle of the bat.', '> When you swing that hard and catch it clean, it only goes one way.', '> I hope they have got a spare ball.', '> The bowler can only stand there and watch.']),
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
 'dog.3': (3, ['Rover, Rico and Gloria time! All three of them! You will not see this at Lords!']),
 'x.dog': (0, ['> Good luck catching that one.', '> Best fielder we have seen all day.', '> He has got the crowd going more than the cricket has.']),
 'over': (0, ['That is the end of the over.', 'And that is the over.', 'That is the end of another over.']),
 'x.over': (0, ['> The fielders are changing over. A chance to think.', '> Good over, that. Plenty in it for everyone.', '> I would have a look at the field before the next one.']),
 'newbat': (0, ['A new batter comes out to the middle.', 'Here comes the next batter.']),
 'bowl.quick': (0, ['Here is the quick bowler. Long run, plenty of pace.', 'A fast bowler, coming in off a long run.']),
 'bowl.pace': (0, ['A change of bowling. Medium pace now.', 'Swing and seam from this end.']),
 'bowl.spin': (0, ['Spin from this end now.', 'Here is the spinner. Watch it turn.', 'A change of pace. Here comes the spinner.']),
 'round': (0, ['He is coming round the wicket.'.replace('He is', 'Now'),]),
 'idle': (0, ['> Not a cloud in the sky. What a place to watch cricket.', '> Somebody down there is on their third pie.', '> The pitch looks good. There are runs in it.', '> That grass looks magnificent.', '> Fielders on their toes now.', '> I had a bat once. My brother broke it.', '> You have to love this game.']),
 'rain': (0, ['Here comes the rain, and the covers are coming on.']),
 'need': (1, ['They need']), 'morefrom': (1, ['more, from']), 'balls': (1, ['balls.']),
 'x.close': (1, ['> This is getting very tight.', '> I can hardly watch.', '> One big hit changes everything here.']),
 'last': (2, ['This is the last ball! Everybody is up!']),
 'win': (3, ['That is it! They have won it! What a game!', 'It is all over, and what a win that is!']),
 'lose': (1, ['And that is the game. Bad luck today, but well played.', 'It is all over. Not your day, but they gave it everything.'.replace('they gave', 'you gave')]),
 'tie': (2, ['It is a tie! You cannot split them!']),
 'champ': (3, ['Champions! They have done it! Lift the trophy!']),
 'innings': (0, ['And that is the end of the innings.']),
 'allout': (1, ['And that is all out!']),
 'chase': (1, ['The chase is on.']),
 'catch': (2, ['Taken!', 'Great hands!', 'Got it! What a grab!', 'Safe as a bank.']), 'drop': (1, ['Oh no, that is a drop!', 'They have dropped it!', 'It has gone through the hands.']),
 'spot': (1, ['Right on the spot!', 'You could not place it any better.']), 'gate': (2, ['Through the gate! Lovely placement.']),
 'again': (0, ['Let us have another look at that.', 'Watch this again.']),
 'thatwas': (1, ['That was']), 'kph': (1, ['kilometres an hour!']),
}
import re
SAY = {'tarrant': 't ˈ a ɹ ə n t', 'orroroo': 'ˌ ɒ ɹ ə ɹ ˈ u ː', 'gardens': 'ɡ ˈ ɑ ː d ᵊ n z', 'makes': 'm ˈ A k s', 'kilometres': 'k ˈ ɪ l ə m ˌ i ː t ə z'} # words the voice does not know
def words(n):
    a = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(); t = 'x x twenty thirty forty fifty sixty seventy eighty ninety'.split()
    if n < 20: return a[n]
    if n < 100: return t[n // 10] + ('-' + a[n % 10] if n % 10 else '')
    return a[n // 100] + ' hundred' + (' and ' + words(n % 100) if n % 100 else '')
def clips():
    for k, (e, ls) in L.items():
        for i, t in enumerate(ls): x = t.startswith('> '); yield f'{k}/{i}', k, t[2:] if x else t, 'x' if x else 'c', min(e, 1) if x else e
    for n in range(0, 251): yield f'n{n}/0', f'n{n}', words(n), 'c', 0.5
    for n in range(0, 10): yield f'w{n}/0', f'w{n}', ['for none', 'for one', 'for two', 'for three', 'for four', 'for five', 'for six', 'for seven', 'for eight', 'for nine'][n] + '.', 'c', 0.5
def speak(tts, text, who, e):
    import numpy as np
    lift = {0: 1, 0.5: 1.01, 1: 1.025, 2: 1.06, 3: 1.095}[e] if who == 'c' else 1 + 0.015 * e; pace = {0: 1.04, 0.5: 1.08, 1: 1.08, 2: 1.12, 3: 1.14}[e] if who == 'c' else 1.06 # a higher, quicker voice when it is exciting
    a = tts.generate(text, sid=26 if who == 'c' else 21, speed=pace / lift); x, sr = np.array(a.samples, dtype=np.float64), a.sample_rate
    if len(x) == 0: raise SystemExit('nothing said: ' + text)
    x = np.interp(np.arange(0, len(x) - 1, lift), np.arange(len(x)), x)
    env = np.abs(x); loud = np.flatnonzero(env > 0.012 * env.max() + 1e-4); a0, a1 = max(0, loud[0] - int(0.02 * sr)), min(len(x), loud[-1] + int(0.06 * sr)); x = x[a0:a1]; f = int(0.008 * sr); x[:f] *= np.linspace(0, 1, f); x[-f * 3:] *= np.linspace(1, 0, f * 3); return x, sr
def main():
    src, work, part, parts = sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else -1, int(sys.argv[4]) if len(sys.argv) > 4 else 1; os.makedirs(work, exist_ok=True); allc = list(clips()); name = lambda t, w, e: os.path.join(work, hashlib.md5(f'{t}|{w}|{e}|3{"s" * any(q in t.lower() for q in SAY)}'.encode()).hexdigest()[:14])
    if part >= 0:
        import sherpa_onnx as so, soundfile as sf
        own = f'{work}/words{part}.txt'; open(own, 'w').write(''.join(f'{k} {v}\n' for k, v in SAY.items()))
        tts = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(kokoro=so.OfflineTtsKokoroModelConfig(model=f'{src}/model.onnx', voices=f'{src}/voices.bin', tokens=f'{src}/tokens.txt', data_dir=f'{src}/espeak-ng-data', lexicon=f'{src}/lexicon-gb-en.txt,{own}'), num_threads=1)))
        for i, (_, _, t, w, e) in enumerate(allc):
            f = name(t, w, e)
            if i % parts != part or os.path.exists(f + '.ogg'): continue
            if not os.path.exists(f + '.wav'): x, sr = speak(tts, t, w, e); sf.write(f + '.wav', x, sr)
            tone = 'highpass=f=110,equalizer=f=220:t=q:w=1:g=2,equalizer=f=3200:t=q:w=1.1:g=3.5,lowpass=f=9500,acompressor=threshold=-22dB:ratio=4:attack=4:release=90:makeup=5' + (',volume=2dB' if e >= 2 else '') + ',alimiter=limit=0.89' # like someone on a headset microphone in the box
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f + '.wav', '-af', f'loudnorm=I=-17:TP=-2:LRA=11,aresample=24000,{tone}', '-ac', '1', '-ar', '24000', '-c:a', 'libopus', '-b:a', '26k', '-application', 'voip', f + '.ogg'], check=True)
        return
    out, idx, at = open('cricket/sounds/calls.bin', 'wb'), {}, 0
    for _, k, t, w, e in allc: d = open(name(t, w, e) + '.ogg', 'rb').read(); out.write(d); idx.setdefault(k, []).append([at, len(d), t]); at += len(d)
    json.dump(idx, open('cricket/sounds/calls.json', 'w'), separators=(',', ':')); print(len(allc), 'clips', at // 1024, 'KB')
if __name__ == '__main__': main()
