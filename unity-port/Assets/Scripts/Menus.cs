// The menu: a board with buttons. Point at one and pull the trigger.
using System;
using System.Collections.Generic;
using UnityEngine;

public class Menus
{
    class Button_ { public Vector2 at; public Vector2 half; public Renderer face; public Action press; }

    public string title = "";
    readonly Transform root;
    readonly List<Button_> buttons = new List<Button_>();
    readonly Material back, plain, lit;
    const float ROW = 0.2f;

    public Menus(Vector3 at)
    {
        root = new GameObject("Menu").transform; root.position = at;
        back = Colour(new Color(0.05f, 0.08f, 0.18f)); plain = Colour(new Color(0.14f, 0.24f, 0.5f)); lit = Colour(new Color(0.9f, 0.62f, 0.08f));
    }

    static Material Colour(Color c)
    {
        var t = new Texture2D(1, 1); t.SetPixel(0, 0, c); t.Apply();
        return Art.Flat(t);
    }

    Renderer Box(Vector3 at, Vector2 size, Material m)
    {
        var o = GameObject.CreatePrimitive(PrimitiveType.Quad); UnityEngine.Object.Destroy(o.GetComponent<Collider>());
        o.transform.SetParent(root, false); o.transform.localPosition = at; o.transform.localScale = new Vector3(size.x, size.y, 1);
        var r = o.GetComponent<Renderer>(); r.sharedMaterial = m; return r;
    }

    void Text(string words, Vector3 at, float height)
    {
        var t = new GameObject("Text").AddComponent<TextMesh>();
        t.transform.SetParent(root, false); t.transform.localPosition = at;
        t.font = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");
        t.GetComponent<MeshRenderer>().sharedMaterial = t.font.material;
        t.fontSize = 90; t.characterSize = height * 10 / 90; t.anchor = TextAnchor.MiddleCenter; t.alignment = TextAlignment.Center;
        t.text = words;
    }

    public void Clear()
    {
        foreach (Transform child in root) UnityEngine.Object.Destroy(child.gameObject);
        buttons.Clear(); title = "";
    }

    public void Title(string words)
    {
        title = words;
        Box(new Vector3(0, -0.12f, 0.02f), new Vector2(2.3f, 1.95f), back);
        Text(words, new Vector3(0, 0.72f, 0), 0.14f);
    }

    public void Note(string words) => Text(words, new Vector3(0, 0.55f, 0), 0.07f);

    // column: -1 left, 0 middle, 1 right.
    public void Button(int line, string words, Action press, int column = 0)
    {
        var at = new Vector2(column * 0.55f, 0.38f - line * ROW);
        var size = new Vector2(column == 0 ? 1.4f : 1.04f, ROW * 0.84f);
        var face = Box(new Vector3(at.x, at.y, 0.01f), size, plain);
        Text(words, new Vector3(at.x, at.y, 0), 0.085f);
        buttons.Add(new Button_ { at = at, half = size / 2, face = face, press = press });
    }

    public void Point(Vector3 from, Vector3 aim, bool pressed)
    {
        if (Mathf.Abs(aim.z) < 0.01f) return;
        float far = (root.position.z - from.z) / aim.z;
        var hit = from + aim * far - root.position;
        Button_ on = null;
        foreach (var b in buttons)
        {
            bool over = far > 0 && Mathf.Abs(hit.x - b.at.x) < b.half.x && Mathf.Abs(hit.y - b.at.y) < b.half.y;
            b.face.sharedMaterial = over ? lit : plain;
            if (over) on = b;
        }
        if (pressed && on != null) on.press();
    }
}
