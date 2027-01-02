// Rico, Rover and Gloria, Louis, and bag time. They are the browser game's own models, held mid-run.
// Rico time at 50, Rover and Rico at 100, all three at 150. Louis after three boundaries in a row. Bag time at 200.
using UnityEngine;

public class Extras : MonoBehaviour
{
    class Runner { public Transform t; public float lag, rx, rz, speed, hop; }
    readonly System.Collections.Generic.List<Runner> out_ = new System.Collections.Generic.List<Runner>();
    TextMesh sign;
    AudioSource voice;
    System.Action<string> bark;
    float t, long_, next;
    bool bag;
    public bool On => out_.Count > 0;

    public void Setup(System.Action<string> play)
    {
        bark = play;
        voice = gameObject.AddComponent<AudioSource>();
        sign = new GameObject("BigSign").AddComponent<TextMesh>();
        sign.font = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");
        sign.GetComponent<MeshRenderer>().sharedMaterial = sign.font.material;
        sign.fontSize = 120; sign.characterSize = 0.2f; sign.anchor = TextAnchor.MiddleCenter; sign.alignment = TextAlignment.Center;
        sign.transform.position = new Vector3(0, 10, 28); sign.color = Color.yellow;
    }

    void Add(string who, float lag, float rx, float rz, float speed, float hop)
    {
        var o = new GameObject(who).transform;
        Art.Build(Art.LoadModel("people/" + who), "people/", o);
        out_.Add(new Runner { t = o, lag = lag, rx = rx, rz = rz, speed = speed, hop = hop });
    }

    public void Stop()
    {
        foreach (var r in out_) Destroy(r.t.gameObject);
        out_.Clear(); bag = false;
        if (voice != null) voice.Stop();
        if (sign != null) sign.text = "";
    }

    public void Dogs(int score)
    {
        Stop(); t = 0; long_ = 30; next = 1;
        Add("rico", 0, 14, 22, 8, 0.12f);
        if (score >= 100) Add("rover", 1.6f, 15, 23, 8, 0.12f);
        if (score >= 150) Add("gloria", 3.2f, 13, 21, 8, 0.12f);
        sign.text = score >= 150 ? "ROVER, RICO AND GLORIA TIME" : score >= 100 ? "ROVER AND RICO TIME" : "RICO TIME";
    }

    public void Louis()
    {
        Stop(); t = 0; long_ = 30; next = 1;
        Add("louis", 0, 11, 20, 5, 0.09f);
        sign.text = "LOUIS TIME";
    }

    public void BagTime()
    {
        Stop(); t = 0; long_ = 40; next = 5; bag = true;
        Add("tarrant", 0, 7, 16, 5.5f, 0.08f);
        sign.text = "IT'S BAG TIME!";
        voice.PlayOneShot(Resources.Load<AudioClip>("audio/bagtime"));
    }

    void Update()
    {
        if (!On) return;
        t += Time.deltaTime;
        if (t > long_) { Stop(); return; }
        // Laps of the middle of the ground, never across the pitch between the batter and bowler.
        foreach (var r in out_)
        {
            float a = (t * r.speed - r.lag) / ((r.rx + r.rz) / 2);
            var p = new Vector3(Mathf.Sin(a) * r.rx, Mathf.Abs(Mathf.Sin(t * r.speed * 1.6f + r.lag)) * r.hop, 10 + Mathf.Cos(a) * r.rz);
            var going = new Vector3(Mathf.Cos(a) * r.rx, 0, -Mathf.Sin(a) * r.rz);
            r.t.position = p; r.t.rotation = Quaternion.LookRotation(going * -1); // the models face backwards on Unity's axes
        }
        if (t < next) return;
        if (bag) { next += 5; voice.PlayOneShot(Resources.Load<AudioClip>("audio/bagwho")); sign.text = "WHO'S GOT THE BAG?!"; }
        else { next += Random.Range(0.4f, 2.5f); bark("bark"); }
    }
}
