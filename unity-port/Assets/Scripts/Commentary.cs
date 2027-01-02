// The two voices from the browser game's commentary box.
using System.Collections.Generic;
using UnityEngine;

public class Commentary : MonoBehaviour
{
    readonly Dictionary<string, List<AudioClip>> kinds = new Dictionary<string, List<AudioClip>>();
    readonly Queue<AudioClip> queue = new Queue<AudioClip>();
    AudioSource voice;
    public bool on = true;
    float quiet; int rank;

    void Awake() => voice = gameObject.AddComponent<AudioSource>();

    List<AudioClip> Lines(string kind)
    {
        if (kinds.TryGetValue(kind, out var list)) return list;
        list = new List<AudioClip>();
        for (int i = 0; ; i++)
        {
            var clip = Resources.Load<AudioClip>("commentary/" + kind.Replace('.', '-') + "_" + i);
            if (clip == null) break;
            list.Add(clip);
        }
        return kinds[kind] = list;
    }

    // weight 3 cuts in on anything less; 0 is only said when nobody is talking.
    public void Say(string kind, int weight = 1, string then = null)
    {
        if (!on) return;
        bool busy = voice.isPlaying || queue.Count > 0;
        if (busy && (weight == 0 || weight < rank)) return;
        var lines = Lines(kind);
        if (lines.Count == 0) return;
        queue.Clear(); voice.Stop(); rank = weight;
        queue.Enqueue(lines[Random.Range(0, lines.Count)]);
        if (then != null && Lines(then).Count > 0 && Random.value < 0.45f) queue.Enqueue(Lines(then)[Random.Range(0, Lines(then).Count)]);
        quiet = 0;
    }

    public void Hush() { queue.Clear(); voice.Stop(); }

    void Update()
    {
        if (voice.isPlaying) { quiet = 0; return; }
        quiet += Time.deltaTime;
        if (queue.Count > 0 && quiet > 0.12f) voice.PlayOneShot(queue.Dequeue());
    }
}
