// Adds a "Shed" menu to Unity: Shed > Set up the game does the fiddly settings in one go.
using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;

public class ShedTextures : AssetPostprocessor
{
    void OnPreprocessTexture()
    {
        if (!assetPath.Contains("Resources/grounds/")) return;
        var t = (TextureImporter)assetImporter;
        t.maxTextureSize = 4096; t.wrapMode = TextureWrapMode.Clamp; t.npotScale = TextureImporterNPOTScale.ToNearest; t.anisoLevel = 8;
    }
}

public static class ShedSetup
{
    [MenuItem("Shed/Set up the game")]
    static void SetUp()
    {
        // Shaders the game asks for by name have to be told to come along.
        var settings = new SerializedObject(AssetDatabase.LoadAllAssetsAtPath("ProjectSettings/GraphicsSettings.asset")[0]);
        var list = settings.FindProperty("m_AlwaysIncludedShaders");
        foreach (var name in new[] { "Unlit/Texture", "Standard" }) // text uses the built-in font, which comes along by itself
        {
            var shader = Shader.Find(name); bool there = false;
            for (int i = 0; i < list.arraySize; i++) there |= list.GetArrayElementAtIndex(i).objectReferenceValue == shader;
            if (!there) { list.InsertArrayElementAtIndex(list.arraySize); list.GetArrayElementAtIndex(list.arraySize - 1).objectReferenceValue = shader; }
        }
        settings.ApplyModifiedProperties();

        var scene = EditorSceneManager.NewScene(NewSceneSetup.DefaultGameObjects, NewSceneMode.Single);
        var extra = GameObject.Find("Directional Light"); if (extra != null) Object.DestroyImmediate(extra); // the game makes its own
        new GameObject("Cricket").AddComponent<CricketGame>();
        Directory.CreateDirectory("Assets/Scenes");
        EditorSceneManager.SaveScene(scene, "Assets/Scenes/Cricket.unity");
        EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene("Assets/Scenes/Cricket.unity", true) };

        PlayerSettings.companyName = "Shed games";
        PlayerSettings.productName = "Shed Cricket";
        PlayerSettings.SetApplicationIdentifier(UnityEditor.Build.NamedBuildTarget.Android, "com.shedgames.cricket");
        PlayerSettings.SetScriptingBackend(UnityEditor.Build.NamedBuildTarget.Android, ScriptingImplementation.IL2CPP);
        PlayerSettings.Android.targetArchitectures = AndroidArchitecture.ARM64;
        PlayerSettings.colorSpace = ColorSpace.Linear;
        AssetDatabase.SaveAssets();
        Debug.Log("Shed Cricket is set up. Now switch to Android and press Build And Run.");
    }
}
