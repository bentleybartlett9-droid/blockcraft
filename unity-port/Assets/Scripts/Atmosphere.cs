// A big screen that shows the game live, flags round the rope, and camera flashes in the crowd when something happens.
using System.Collections.Generic;
using UnityEngine;

public class Atmosphere : MonoBehaviour
{
    Camera eye; RenderTexture picture; TextMesh caption;
    readonly List<Transform> flags = new List<Transform>();
    Effects effects; Transform ball;
    float excite, wait; int frame;

    public void Setup(Effects sparks, Transform theBall)
    {
        effects = sparks; ball = theBall;
        picture = new RenderTexture(512, 288, 16);
        eye = new GameObject("ScreenCamera").AddComponent<Camera>();
        eye.enabled = false; eye.targetTexture = picture; eye.stereoTargetEye = StereoTargetEyeMask.None; eye.fieldOfView = 35; eye.farClipPlane = 1000;

        var at = new Vector3(-17, 7, 48);
        var turn = Quaternion.LookRotation(at - new Vector3(0, 1.6f, 0));
        var frameBox = Art.Shape(PrimitiveType.Cube, at + turn * new Vector3(0, 0, 0.2f), new Vector3(10.4f, 6.4f, 0.3f), Color.black);
        frameBox.rotation = turn;
        var screen = Art.Shape(PrimitiveType.Quad, at, new Vector3(9.8f, 5.5f, 1), Color.white);
        screen.rotation = turn; screen.GetComponent<Renderer>().material = Art.Flat(picture);
        Art.Shape(PrimitiveType.Cube, at + new Vector3(0, -5, 0.3f), new Vector3(0.5f, 4, 0.5f), Color.black);

        caption = new GameObject("Caption").AddComponent<TextMesh>();
        caption.font = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");
        caption.GetComponent<MeshRenderer>().sharedMaterial = caption.font.material;
        caption.fontSize = 90; caption.characterSize = 0.09f; caption.anchor = TextAnchor.MiddleCenter;
        caption.transform.SetPositionAndRotation(at + turn * new Vector3(0, -2.3f, -0.05f), turn);

        var colours = new[] { Color.yellow, Color.red, Color.white };
        for (int i = 0; i < 24; i++)
        {
            float a = i / 24f * 2 * Mathf.PI;
            var pole = new GameObject("Flag").transform;
            pole.position = new Vector3(Mathf.Sin(a) * 63, 0, 10 + Mathf.Cos(a) * 63);
            pole.rotation = Quaternion.Euler(0, a * Mathf.Rad2Deg, 0);
            Art.Shape(PrimitiveType.Cube, new Vector3(0, 1.4f, 0), new Vector3(0.07f, 2.8f, 0.07f), Color.white, pole);
            var cloth = new GameObject("Cloth").transform; cloth.SetParent(pole, false); cloth.localPosition = new Vector3(0, 2.4f, 0);
            Art.Shape(PrimitiveType.Cube, new Vector3(0.6f, 0, 0), new Vector3(1.2f, 0.7f, 0.03f), colours[i % 3], cloth);
            flags.Add(cloth);
        }
    }

    public void Cheer(float how, string words) { excite = how; caption.text = words; }

    void Update()
    {
        excite = Mathf.Max(0, excite - Time.deltaTime * 0.25f);
        for (int i = 0; i < flags.Count; i++)
            flags[i].localRotation = Quaternion.Euler(0, Mathf.Sin(Time.time * (2 + 6 * excite) + i) * (12 + 40 * excite), 0);
        if (excite > 0.3f && (wait -= Time.deltaTime) <= 0)
        {
            wait = 0.06f;
            float a = Random.Range(0, 2 * Mathf.PI);
            effects.Add(new Vector3(Mathf.Sin(a) * 70, Random.Range(1.5f, 6f), 10 + Mathf.Cos(a) * 70), Vector3.zero, Color.white, 0.5f, 0.12f, 0);
        }
        // The screen is drawn every third frame, to spare the headset. It follows the ball when it is in play.
        if (++frame % 3 != 0) return;
        eye.transform.position = new Vector3(9, 5, -9);
        var look = ball.position.y > -1 ? ball.position : new Vector3(0, 1, 8);
        eye.transform.rotation = Quaternion.LookRotation(look - eye.transform.position);
        eye.Render();
    }
}
