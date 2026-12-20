#!/usr/bin/env python3
"""
Tanıtım videosuna seslendirme ekler (geliştirici aracı; ffmpeg, Node ve macOS gerekir).

  python3 scripts/promo/add-voice.py <video.mp4> --lang tr|en --script <metin.json> [--out <çıktı.mp4>]

Metin dosyası (scripts/promo/voice/*.json), dile göre cümleler ve videodaki başlangıç saniyeleri:
  {"tr": [{"at": 0.15, "text": "Hepsini yuvaya götürebilir misin?"}, ...],
   "en": [{"at": 0.15, "text": "Can you get every penguin home?"}, ...]}

Sesler:
  tr  macOS `say`, sistemin varsayılan Türkçe sesi (Siri, Elif premium; Ayarlar → Erişilebilirlik →
      Seslendirilen İçerik'te seçili ses). Başka bir ses seçiliyse o konuşur.
  en  Kokoro (af_heart), `npx hyperframes tts` ile. Python ortamı ~/.cache/pengolo-tts/venv
      (yoksa: uv venv --python 3.12 ~/.cache/pengolo-tts/venv &&
       uv pip install --python ~/.cache/pengolo-tts/venv/bin/python kokoro-onnx soundfile).

Adımlar: her cümle üretilir, baştaki/sondaki sessizlik kırpılır → hepsi tek seslendirme kanalında
yerine konur → videonun kendi sesi (müzik + efektler) seslendirme konuşurken kısılır → toplanır.
Görüntü yeniden kodlanmaz. Bütün ses 48 kHz stereo işlenir: farklı örnekleme hızlarını tek bir
filtre zincirinde karıştırmak sesi bozuyordu (konuşma kayboldu, efektler çift duyuldu; 2026-12-20).

Cümle bir sonrakinin başlangıcına ya da videonun sonuna taşarsa uyarır; metni kısaltmak gerekir.
Çıktı varsayılanı: <video>-vo.mp4
"""
import argparse
import json
import os
import subprocess
import sys
import tempfile

RATE = 48000
TRIM = ('silenceremove=start_periods=1:start_threshold=-50dB,areverse,'
        'silenceremove=start_periods=1:start_threshold=-50dB,areverse')
KOKORO_PYTHON = os.path.expanduser('~/.cache/pengolo-tts/venv/bin/python')


def run(cmd, **kw):
    subprocess.run(cmd, check=True, **kw)


def duration(path):
    out = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path],
                         capture_output=True, text=True, check=True).stdout
    return float(out.strip())


def speak(lang, text, raw):
    if lang == 'tr':
        run(['say', '-o', raw, text], stdin=subprocess.DEVNULL)
    else:
        if not os.path.exists(KOKORO_PYTHON):
            sys.exit(f'Kokoro ortamı yok: {KOKORO_PYTHON} (kurulum belgenin başında)')
        env = dict(os.environ, HYPERFRAMES_PYTHON=KOKORO_PYTHON)
        # Proje kökünde çalıştırılırsa hyperframes .env dosyasını okur; boş bir klasörden çağrılır.
        run(['npx', '--yes', 'hyperframes', 'tts', text, '--voice', 'af_heart', '--output', raw],
            env=env, cwd=tempfile.gettempdir(), stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('video')
    ap.add_argument('--lang', required=True, choices=['tr', 'en'])
    ap.add_argument('--script', required=True)
    ap.add_argument('--out')
    a = ap.parse_args()

    lines = json.load(open(a.script, encoding='utf-8'))[a.lang]
    total = duration(a.video)
    out = a.out or os.path.splitext(a.video)[0] + '-vo.mp4'

    with tempfile.TemporaryDirectory() as tmp:
        clips = []
        for i, line in enumerate(lines):
            raw = os.path.join(tmp, f'raw{i}.aiff' if a.lang == 'tr' else f'raw{i}.wav')
            wav = os.path.join(tmp, f'line{i}.wav')
            speak(a.lang, line['text'], raw)
            run(['ffmpeg', '-loglevel', 'error', '-y', '-i', raw, '-af', TRIM, '-ar', str(RATE), '-ac', '2', wav])
            length = duration(wav)
            end = line['at'] + length
            limit = lines[i + 1]['at'] if i + 1 < len(lines) else total
            note = '' if end <= limit + 0.05 else f'  ⚠ {end - limit:.2f} sn taşıyor (sınır {limit:.2f})'
            print(f"{line['at']:5.2f}–{end:5.2f}  {line['text']}{note}", flush=True)
            clips.append((wav, line['at']))

        # 1) Seslendirme kanalı
        voice = os.path.join(tmp, 'voice.wav')
        ins, chains = [], []
        for k, (wav, at) in enumerate(clips):
            ms = int(at * 1000)
            ins += ['-i', wav]
            chains.append(f'[{k}:a]adelay={ms}|{ms},apad=whole_dur={total}[v{k}]')
        graph = ';'.join(chains) + ';' + ''.join(f'[v{k}]' for k in range(len(clips))) + \
            f'amix=inputs={len(clips)}:normalize=0,atrim=0:{total}[o]'
        run(['ffmpeg', '-loglevel', 'error', '-y', *ins, '-filter_complex', graph, '-map', '[o]', voice])

        # 2) Videonun kendi sesi
        bed = os.path.join(tmp, 'bed.wav')
        run(['ffmpeg', '-loglevel', 'error', '-y', '-i', a.video, '-vn', '-ar', str(RATE), '-ac', '2', bed])

        # 3) Seslendirme konuşurken alt kanal kısılır, ikisi toplanır
        mix = os.path.join(tmp, 'mix.wav')
        graph = ('[0:a]volume=0.75[bed];[1:a]volume=1.6,asplit=2[vo][key];'
                 '[bed][key]sidechaincompress=threshold=0.02:ratio=8:attack=10:release=350[duck];'
                 f'[duck][vo]amix=inputs=2:normalize=0,atrim=0:{total},alimiter=limit=0.95[a]')
        run(['ffmpeg', '-loglevel', 'error', '-y', '-i', bed, '-i', voice, '-filter_complex', graph, '-map', '[a]', mix])

        run(['ffmpeg', '-loglevel', 'error', '-y', '-i', a.video, '-i', mix, '-map', '0:v', '-map', '1:a',
             '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', out])
    print('hazır:', out)


if __name__ == '__main__':
    main()
