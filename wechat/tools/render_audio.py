"""离线生成小游戏原声。使用 Python 3 和 FFmpeg（或 pip 安装 imageio-ffmpeg），无需联网。"""

from array import array
from pathlib import Path
import shutil
import subprocess
import wave

# 移植自原游戏 sound.js。每小节八个八分音符，0 为休止；低音落在第一、第三拍。
MELODY = (
    (71, 0, 74, 76, 0, 74, 71, 0), (69, 0, 66, 0, 0, 69, 71, 74),
    (76, 0, 79, 0, 78, 76, 74, 0), (71, 0, 0, 69, 71, 0, 0, 0),
    (72, 0, 76, 79, 0, 76, 74, 72), (69, 0, 0, 66, 0, 69, 72, 74),
    (71, 0, 69, 0, 67, 0, 0, 0), (0, 0, 62, 0, 64, 0, 66, 69),
)
BASS = ((43, 50), (42, 45), (40, 47), (38, 47), (36, 43), (38, 45), (43, 50), (38, 45))
CUES = {"move": [76], "start": [67, 71, 74, 79], "ping": [86, 91],
        "back": [72, 67], "confirm": [74, 79]}
OUT = Path(__file__).resolve().parents[1] / "game" / "assets" / "audio"
RATE = 22050  # 单声道采样率，足以保留复古方波的高音。


def note(track, pitch, start, length, volume, triangle=False):
    """按 MIDI 音高把短音混入采样轨，低音用三角波，旋律和提示音用方波。"""
    frequency = 440 * 2 ** ((pitch - 69) / 12)
    offset = round(start * RATE)
    for i in range(round(length * RATE)):
        t = i / RATE
        phase = (t * frequency) % 1
        value = 1 - abs((phase + .25) % 1 - .5) * 4 if triangle else (1 if phase < .5 else -1)
        # 和原声一样先用 8 毫秒渐强再指数衰减，最后一音的尾巴接入下一圈。
        gain = t / .008 if t < .008 else (.0001 / volume) ** ((t - .008) / (length - .008))
        track[(offset + i) % len(track)] += volume * gain * value


def pcm(track):
    """按统一音量转成 16 位采样，播放端还原增益，保留各声部音量比例。"""
    return array("h", (round(v * 4 * 32767) for v in track)).tobytes()


def render_music(encoder, name, bpm):
    """渲染完整八小节；午高峰保留原曲加速后的反拍。"""
    step = 30 / bpm
    track = [0.] * round(64 * step * RATE)
    for bar, pitches in enumerate(MELODY):
        for beat, pitch in enumerate(pitches):
            start = (bar * 8 + beat) * step
            bass = BASS[bar][beat // 4]
            if pitch:
                note(track, pitch, start, step * 1.5, .035)
            if beat % 4 == 0:
                note(track, bass, start, step * 3, .12, True)
            if name == "rush" and beat % 2:
                note(track, bass + 12, start, step * .42, .052, True)
    # 配乐时长较长，压缩到 64 kbps，给小游戏主包留空间。
    subprocess.run([encoder, "-loglevel", "error", "-y", "-f", "s16le", "-ar", str(RATE),
                    "-ac", "1", "-i", "-", "-c:a", "libmp3lame", "-b:a", "64k",
                    str(OUT / (name + ".mp3"))], input=pcm(track), check=True)


def main():
    """在工程内重建两条配乐和五种提示音；找不到编码器时明确提示缺少的依赖。"""
    encoder = shutil.which("ffmpeg")
    if not encoder:
        import imageio_ffmpeg
        encoder = imageio_ffmpeg.get_ffmpeg_exe()
    OUT.mkdir(parents=True, exist_ok=True)
    render_music(encoder, "normal", 104)
    render_music(encoder, "rush", 140)
    # 短音直接存 WAV，避免 MP3 编码延时让按键反馈变慢。
    for name, pitches in CUES.items():
        track = [0.] * round((.08 * (len(pitches) - 1) + .18) * RATE)
        for i, pitch in enumerate(pitches):
            note(track, pitch, i * .08, .18, .055)
        with wave.open(str(OUT / (name + ".wav")), "wb") as out:
            out.setparams((1, 2, RATE, 0, "NONE", ""))
            out.writeframes(pcm(track))


if __name__ == "__main__":
    main()
