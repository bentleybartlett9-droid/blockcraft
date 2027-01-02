// The game modes and how a match goes. No Unity in here, so it can be tested on its own.
using System;
using System.Collections.Generic;
using System.Linq;

namespace Shed
{
    public class Mode
    {
        public string id, name, blurb, group;
        public int balls = int.MaxValue, wickets = 10, players = 1, style = -1;
        public bool test, bowling, catching, versus, chase, hard, boundariesOnly, round, gates, pick;

        public static readonly Mode[] ALL =
        {
            new Mode { group = "Matches", id = "test", name = "Test match", blurb = "Two innings each. No limit on balls", versus = true, test = true },
            new Mode { group = "Matches", id = "t20", name = "T20", blurb = "20 overs each", balls = 120, versus = true },
            new Mode { group = "Matches", id = "odi", name = "One-day", blurb = "50 overs each", balls = 300, versus = true },
            new Mode { group = "Matches", id = "t10", name = "T10", blurb = "10 overs each", balls = 60, versus = true },
            new Mode { group = "Matches", id = "hundred", name = "100-ball", blurb = "100 balls each", balls = 100, versus = true },
            new Mode { group = "Matches", id = "five", name = "Five-over bash", blurb = "Five overs, five wickets", balls = 30, wickets = 5, versus = true },
            new Mode { group = "Matches", id = "super", name = "Super over", blurb = "One over, two wickets", balls = 6, wickets = 2, versus = true },
            new Mode { group = "Matches", id = "golden", name = "Golden wicket", blurb = "One wicket each", balls = 60, wickets = 1, versus = true },
            new Mode { group = "Matches", id = "cup", name = "World cup", blurb = "Win three T10 knockouts", balls = 60, versus = true },
            new Mode { group = "Challenges", id = "chase", name = "Quick chase", blurb = "18 balls and a big target", balls = 18, wickets = 3, chase = true },
            new Mode { group = "Challenges", id = "death", name = "Death overs", blurb = "Five overs and a huge target", balls = 30, wickets = 4, chase = true },
            new Mode { group = "Challenges", id = "sixes", name = "Six hitting", blurb = "12 balls. How many can you clear?", balls = 12, hard = true },
            new Mode { group = "Challenges", id = "targets", name = "Targets", blurb = "Hit it through the gate", balls = 12, gates = true },
            new Mode { group = "Challenges", id = "boundary", name = "Boundaries only", blurb = "Only fours and sixes count", balls = 18, wickets = 2, hard = true, boundariesOnly = true },
            new Mode { group = "Challenges", id = "express", name = "Express pace", blurb = "The quickest bowler there is", balls = 18, wickets = 2, hard = true, style = 0 },
            new Mode { group = "Challenges", id = "spinweb", name = "Spin trial", blurb = "Huge turn", balls = 18, wickets = 2, hard = true, style = 5 },
            new Mode { group = "Challenges", id = "survival", name = "Survival", blurb = "One wicket. It keeps getting faster", wickets = 1 },
            new Mode { group = "Challenges", id = "rearguard", name = "Save the Test", blurb = "Six overs. Just survive", balls = 36, wickets = 2 },
            new Mode { group = "Practice", id = "nets", name = "Batting nets", blurb = "Bat as long as you like", wickets = int.MaxValue },
            new Mode { group = "Practice", id = "pick", name = "Pick your bowler", blurb = "Choose who bowls", wickets = int.MaxValue, pick = true },
            new Mode { group = "Practice", id = "round", name = "360 challenge", blurb = "Score in all eight parts", balls = 36, round = true },
            new Mode { group = "Bowl and field", id = "wickets", name = "Wicket hunt", blurb = "12 balls. Take all the wickets you can", balls = 12, bowling = true },
            new Mode { group = "Bowl and field", id = "allout", name = "Bowl them out", blurb = "All ten, in as few balls as you can", balls = 90, bowling = true },
            new Mode { group = "Bowl and field", id = "bowlnets", name = "Bowling nets", blurb = "Bowl as long as you like", wickets = int.MaxValue, bowling = true },
            new Mode { group = "Bowl and field", id = "slips", name = "Slips catching", blurb = "Three drops and it is over", wickets = 3, catching = true },
            new Mode { group = "Bowl and field", id = "high", name = "High catches", blurb = "Big ones out of the sky. Three drops", wickets = 3, catching = true },
            new Mode { group = "Friends", id = "duel", name = "Pass the bat", blurb = "Two players, two overs each", balls = 12, wickets = 3, players = 2 },
            new Mode { group = "Friends", id = "trio", name = "Three-way", blurb = "Three players, an over at a time", balls = 12, wickets = 3, players = 3 },
        };
    }

    public class Match
    {
        static readonly Dictionary<string, double> STR = new Dictionary<string, double> { { "rookie", 0.78 }, { "club", 0.86 }, { "pro", 1 }, { "legend", 1.12 }, { "insane", 1.25 } };
        static readonly Dictionary<string, double> ASK = new Dictionary<string, double> { { "rookie", 10 }, { "club", 12 }, { "pro", 12.5 }, { "legend", 13.5 }, { "insane", 14.5 } };

        public readonly Mode mode; public readonly string level;
        public readonly Innings[] cards; public int player, cupRound = 1, gateHits;
        public int target = -1, theirs = -1; public bool done, won; public string result = "";
        public int innings, mine, theirTotal; public string news = ""; // for a Test
        public double longest; public readonly HashSet<int> lit = new HashSet<int>();
        readonly Random rng;

        public Innings Card => cards[player];

        public Match(Mode mode, string level, bool chaseInstead, Random rng, int cupRound = 1)
        {
            this.mode = mode; this.level = level; this.rng = rng; this.cupRound = cupRound;
            cards = Enumerable.Range(0, mode.players).Select(_ => new Innings { maxBalls = mode.balls, maxWickets = mode.wickets }).ToArray();
            if (mode.chase) target = (int)Math.Round(mode.balls / 6.0 * ASK[level] * Between(0.88, 1.12)) + 1;
            if (mode.versus && chaseInstead && !mode.test) { theirs = Computer(); target = theirs + 1; }
        }

        double Between(double a, double b) => a + rng.NextDouble() * (b - a);

        // What the other side makes.
        int Computer()
        {
            if (mode.test) return (int)Math.Round(240 * STR[level] * Between(0.55, 1.35));
            double perBall = mode.balls <= 6 ? 1.9 : mode.balls <= 30 ? 1.8 : mode.balls <= 60 ? 1.6 : mode.balls <= 120 ? 1.35 : 0.93;
            if (mode.wickets == 1) perBall *= 0.5;
            return Math.Max(1, (int)Math.Round(mode.balls * perBall * STR[level] * Between(0.78, 1.18) * (1 + (cupRound - 1) * 0.06)));
        }

        // One ball has finished. part: which eighth of the ground it went to. Says true when the over ends.
        public bool Ball(int runs, bool isOut, double metres = 0, int part = -1)
        {
            if (done) return false;
            if (mode.boundariesOnly && runs < 4) runs = 0;
            var c = Card; c.Ball(runs, isOut);
            if (runs == 6) longest = Math.Max(longest, metres);
            if (mode.gates && runs > 0) gateHits++;
            if (mode.round && runs > 0 && part >= 0) lit.Add(part);
            if (isOut) c.NextBatter();
            bool overEnd = c.balls % 6 == 0, finished = c.Over;
            if (target > 0 && c.runs >= target) finished = true;
            if (mode.round && lit.Count == 8) finished = true;
            if (mode.players > 1)
            {
                if (cards.All(x => x.Over)) Finish();
                else if (finished || (mode.players == 3 && overEnd))
                    do player = (player + 1) % mode.players; while (Card.Over);
            }
            else if (finished) Finish();
            return overEnd;
        }

        public void Finish()
        {
            if (done) return;
            var c = Card;
            if (mode.test)
            {
                int them = Computer();
                if (innings == 0)
                {
                    innings = 1; mine = c.runs; theirTotal = them;
                    news = "You made " + c.runs + ". They made " + them + ".\nYour second innings";
                    cards[0] = new Innings { maxBalls = mode.balls, maxWickets = mode.wickets };
                    return;
                }
                done = true;
                int lead = mine + c.runs - theirTotal; // what they need to draw level, batting last
                int chase = (int)Math.Round(them * 0.85);
                won = lead > 0 && chase < lead;
                result = lead < 0 ? "Beaten by an innings" : won ? "You won by " + (lead - chase) + " runs!" : chase == lead ? "A tie" : "They chased " + (lead + 1) + ". You lost";
                return;
            }
            done = true;
            if (mode.players > 1)
            {
                int best = cards.Max(x => x.runs);
                var top = Enumerable.Range(0, mode.players).Where(i => cards[i].runs == best).Select(i => "Player " + (i + 1)).ToList();
                result = (top.Count > 1 ? "Tie: " + string.Join(" and ", top) : top[0] + " wins") + "\n" + string.Join("   ", cards.Select((x, i) => "P" + (i + 1) + " " + x.runs));
            }
            else if (target > 0) { won = c.runs >= target; result = won ? "You chased it down!" : c.runs == target - 1 ? "A tie" : "Lost by " + (target - 1 - c.runs); }
            else if (mode.versus)
            {
                theirs = Computer();
                won = c.runs > theirs;
                result = won ? "You won! They made " + theirs : c.runs == theirs ? "A tie" : "They got there. You lost";
            }
            else if (mode.catching) result = c.runs + " catches";
            else if (mode.bowling) { won = c.wickets >= mode.wickets; result = c.wickets + " wickets for " + c.runs + " runs"; }
            else if (mode.id == "sixes") result = c.sixes + " sixes, longest " + Math.Round(longest) + " m";
            else if (mode.gates) result = gateHits + " through the gate";
            else if (mode.round) { won = lit.Count == 8; result = won ? "All the way round!" : lit.Count + " of 8 parts"; }
            else if (mode.id == "survival") result = "You lasted " + c.balls + " balls";
            else if (mode.id == "rearguard") { won = c.wickets < mode.wickets; result = won ? "Test saved!" : "All out"; }
            else result = c.runs + " runs from " + c.balls + " balls";
        }
    }
}
