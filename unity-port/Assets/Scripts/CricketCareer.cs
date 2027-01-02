// Career: 19 games a season for a club. Runs earn coins, coins buy better bats and make your player better,
// and your average decides who wants you next.
using System.Collections.Generic;
using Shed;
using UnityEngine;

public partial class CricketGame
{
    static readonly string[] TIERS = { "Village", "City", "State", "National" };
    static readonly int[] WANT = { 27, 40, 80 }; // the average that moves you up, as in the browser game
    const int SEASON = 19, MOST = 5; // upgrade steps
    int shopAt;
    bool InCareer => mode != null && mode.id == "career";

    static int Get(string k) => PlayerPrefs.GetInt("career-" + k);
    static void Put(string k, int v) => PlayerPrefs.SetInt("career-" + k, v);
    static string[] Lines(string name) => Resources.Load<TextAsset>("career/" + name).text.Trim().Split('\n');

    string Club
    {
        get
        {
            int tier = Get("tier");
            if (tier >= 3) return "Australia";
            var list = Lines("clubs")[tier].Trim().Split('|');
            return list[Get("club") % list.Length];
        }
    }

    // The shop: "id price level-you-must-reach"
    List<(string id, int price, int tier)> Shop()
    {
        var shop = new List<(string, int, int)>();
        foreach (var line in Lines("shop"))
        {
            var p = line.Trim().Split(' ');
            if (System.Array.Exists(batIds, b => b.Trim() == p[0])) shop.Add((p[0], int.Parse(p[1]), int.Parse(p[2])));
        }
        shop.Sort((a, b) => a.Item2.CompareTo(b.Item2));
        return shop;
    }

    string CareerBat => PlayerPrefs.GetString("career-bat", "op");
    bool Owns(string id) => id == "op" || Get("own-" + id) == 1;

    // Put the career bat in your hands. In a career a bat is a smaller step up than elsewhere, and there are no special powers.
    void CareerKit()
    {
        batFile = Art.LoadBat(CareerBat);
        Art.BuildBat(batFile, bat);
        kind = new BatKind
        {
            w = batFile.w, len = batFile.len, weight = batFile.weight, boost = 0, spot = false,
            power = (0.82 + (batFile.power - 0.82) * 0.5) * (1 + 0.025 * Get("power")),
            sweet = (0.64 + (batFile.sweet - 0.64) * 0.35) * (1 + 0.06 * Get("timing")),
        };
    }

    void CareerPage(string news = null)
    {
        Open(); mode = null; LoadBat(); // back to your own bat outside career games
        menu.Title("Career");
        int tier = Get("tier"), games = Get("games");
        menu.Note((news != null ? news + "\n" : "") + Club + ", " + TIERS[tier] + ". Season " + (Get("season") + 1) + ", game " + (games + 1) + " of " + SEASON
            + "\nAverage " + (games > 0 ? Get("runs") / games : 0) + (tier < 3 ? " (" + WANT[tier] + " moves you up)" : "") + "   Coins " + Get("coins"));
        menu.Button(0, "Play the next game", () =>
        {
            mode = new Mode { group = "Career", id = "career", name = "Career", blurb = "One wicket: make it count", balls = 60, wickets = 1 };
            levelAt = Mathf.Min(tier, LEVEL_IDS.Length - 1);
            CareerKit();
            Begin(1);
        });
        menu.Button(1, "Bat shop", BatShop);
        menu.Button(2, "Upgrade your player", Upgrades);
        menu.Button(3, "Start again", () =>
        {
            Open(); menu.Title("Start again?"); menu.Note("Your career is wiped");
            menu.Button(0, "No, keep it", () => CareerPage());
            menu.Button(1, "Yes, wipe it", () =>
            {
                foreach (var k in new[] { "tier", "season", "games", "runs", "best", "coins", "club", "power", "timing" }) Put(k, 0);
                foreach (var line in Lines("shop")) Put("own-" + line.Split(' ')[0], 0);
                PlayerPrefs.SetString("career-bat", "op"); PlayerPrefs.Save(); CareerPage();
            });
        });
        menu.Button(4, "Back", Home);
    }

    void BatShop()
    {
        var shop = Shop();
        var item = shop[shopAt % shop.Count];
        var file = Art.LoadBat(item.id);
        Open(); menu.Title("Bats"); // the bat shows in your hand
        bool mine = Owns(item.id), locked = item.tier > Get("tier");
        menu.Note(file.name + (mine ? "" : "  " + item.price + " coins") + "\nYou have " + Get("coins"));
        Art.BuildBat(file, bat); bat.gameObject.SetActive(true);
        string label = CareerBat == item.id ? "Using it" : mine ? "Use it" : locked ? "Reach " + TIERS[item.tier] + " first" : "Buy it";
        menu.Button(0, label, () =>
        {
            if (!mine && !locked && Get("coins") >= item.price) { Put("coins", Get("coins") - item.price); Put("own-" + item.id, 1); mine = true; }
            if (mine) PlayerPrefs.SetString("career-bat", item.id);
            PlayerPrefs.Save(); BatShop();
        });
        menu.Button(1, "Next bat", () => { shopAt = (shopAt + 1) % shop.Count; BatShop(); });
        menu.Button(2, "Last bat", () => { shopAt = (shopAt + shop.Count - 1) % shop.Count; BatShop(); });
        menu.Button(3, "Back", () => CareerPage());
    }

    void Upgrades()
    {
        Open(); menu.Title("Your player"); menu.Note("Coins " + Get("coins"));
        var names = new[] { ("power", "Power"), ("timing", "Timing") };
        for (int i = 0; i < names.Length; i++)
        {
            var (key, name) = names[i];
            int level = Get(key), cost = 300 * (level + 1) * (level + 1);
            menu.Button(i, name + " " + level + "/" + MOST + (level < MOST ? "  (" + cost + ")" : ""), () =>
            {
                if (level < MOST && Get("coins") >= cost) { Put("coins", Get("coins") - cost); Put(key, level + 1); PlayerPrefs.Save(); }
                Upgrades();
            });
        }
        menu.Button(names.Length, "Back", () => CareerPage());
    }

    // A career game is over: add it up, and at the end of a season say who wants you.
    void CareerGame(int runs, int boundaries)
    {
        int tier = Get("tier"), games = Get("games") + 1, total = Get("runs") + runs, earned = runs + 5 * boundaries;
        Put("games", games); Put("runs", total); Put("best", Mathf.Max(Get("best"), runs)); Put("coins", Get("coins") + earned);
        string news = "You made " + runs + " and earned " + earned + " coins.";
        if (games < SEASON) { PlayerPrefs.Save(); CareerPage(news); return; }

        int average = total / games;
        Put("season", Get("season") + 1); Put("games", 0); Put("runs", 0);
        if (tier < 3 && average >= WANT[tier]) { Offers(tier + 1, "You averaged " + average + ". Two clubs want you."); return; }
        if (tier > 0 && average < WANT[tier - 1] / 2) { Put("tier", tier - 1); news = "Dropped. You averaged " + average + "."; }
        else news = "Season over. You averaged " + average + ".";
        PlayerPrefs.Save();
        CareerPage(news);
    }

    void Offers(int tier, string news)
    {
        Put("tier", tier); PlayerPrefs.Save();
        if (tier >= 3) { CareerPage("You are in the national team!"); return; }
        var list = Lines("clubs")[tier].Trim().Split('|');
        int a = Random.Range(0, list.Length), b = (a + 1 + Random.Range(0, list.Length - 1)) % list.Length;
        Open(); menu.Title(TIERS[tier] + " offers"); menu.Note(news);
        menu.Button(0, list[a], () => { Put("club", a); PlayerPrefs.Save(); CareerPage("Welcome to " + list[a]); });
        menu.Button(1, list[b], () => { Put("club", b); PlayerPrefs.Save(); CareerPage("Welcome to " + list[b]); });
    }
}
