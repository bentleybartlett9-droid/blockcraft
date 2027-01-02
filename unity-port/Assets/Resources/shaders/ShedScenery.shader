// Everything exported from the browser game: its light is already worked out in the vertex colours.
Shader "Shed/Scenery"
{
    Properties { _MainTex ("Picture", 2D) = "white" {} _Tone ("Tone", Float) = 1 _Cut ("Cut", Float) = 0 }
    SubShader
    {
        Tags { "RenderType" = "Opaque" }
        Cull Off
        Pass
        {
            CGPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #include "UnityCG.cginc"
            #include "Shed.cginc"
            sampler2D _MainTex; float _Tone, _Cut;
            struct appdata { float4 vertex : POSITION; float2 uv : TEXCOORD0; float4 color : COLOR; UNITY_VERTEX_INPUT_INSTANCE_ID };
            struct v2f { float4 pos : SV_POSITION; float2 uv : TEXCOORD0; float3 color : COLOR; UNITY_VERTEX_OUTPUT_STEREO };
            v2f vert(appdata v)
            {
                v2f o; UNITY_SETUP_INSTANCE_ID(v); UNITY_INITIALIZE_OUTPUT(v2f, o); UNITY_INITIALIZE_VERTEX_OUTPUT_STEREO(o);
                o.pos = UnityObjectToClipPos(v.vertex); o.uv = v.uv; o.color = v.color.rgb; return o;
            }
            float4 frag(v2f i) : SV_Target
            {
                float4 a = tex2D(_MainTex, i.uv);
                if (_Cut > 0.5) clip(a.a - 0.4);
                float3 c = a.rgb * i.color;
                if (_Tone > 0.5) c = ShedTone(c);
                return float4(c, 1);
            }
            ENDCG
        }
    }
}
