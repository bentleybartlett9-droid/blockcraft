// Career, the short version: 19 games a season, and your average decides where you play next.
using Shed;
using UnityEngine;

public partial class CricketGame
{
    static readonly string[] TIERS = { "Village", "City", "State", "National" };
    static readonly int[] WANT = { 27, 40, 80 }; // the average that moves you up, as in the browser game
    const int SEASON = 19;

    static int Get(string k) => PlayerPrefs.GetInt("career-" + k);
    static void Put(string k, int v) => PlayerPrefs.SetInt("career-" + k, v);

    void CareerPage(string news = null)
    {
        Open(); mode = null;
        menu.Title("Career");
        int tier = Get("tier"), games = Get("games");
        menu.Note((news != null ? news + "\n" : "") + TIERS[tier] + ", season " + (Get("season") + 1) + ", game " + (games + 1) + " of " + SEASON
            + "\nAverage " + (games > 0 ? Get("runs") / games : 0) + (tier < 3 ? "   (" + WANT[tier] + " moves you up)" : ""));
        menu.Button(0, "Play the next game", () =>
        {
            mode = new Mode { group = "Career", id = "career", name = "Career", blurb = "One wicket: make it count", balls = 60, wickets = 1 };
            levelAt = Mathf.Min(tier, LEVEL_IDS.Length - 1);
            Begin(1);
        });
        menu.Button(1, "Start again", () => { foreach (var k in new[] { "tier", "season", "games", "runs", "best" }) Put(k, 0); PlayerPrefs.Save(); CareerPage(); });
        menu.Button(2, "Back", Home);
    }

    // A career game is over: add it up, and at the end of a season say what happens.
    void CareerGame(int runs)
    {
        int tier = Get("tier"), games = Get("games") + 1, total = Get("runs") + runs;
        Put("games", games); Put("runs", total); Put("best", Mathf.Max(Get("best"), runs));
        string news = "You made " + runs + ".";
        if (games >= SEASON)
        {
            int average = total / games;
            if (tier < 3 && average >= WANT[tier]) { tier++; news = "An offer! You are playing " + TIERS[tier] + " cricket now."; }
            else if (tier > 0 && average < WANT[tier - 1] / 2) { tier--; news = "Dropped. Back to " + TIERS[tier] + " cricket."; }
            else news = "Season over. You averaged " + average + ".";
            Put("tier", tier); Put("season", Get("season") + 1); Put("games", 0); Put("runs", 0);
        }
        PlayerPrefs.Save();
        CareerPage(news);
    }
}
