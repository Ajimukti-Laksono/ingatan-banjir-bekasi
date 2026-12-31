<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ImageSanitizer
{
    /**
     * Inspect EXIF/metadata for authenticity signals, strip metadata, and store in public storage.
     *
     * @return array{url: string, width: int|null, height: int|null, authenticity_status: string, authenticity_note: string}
     */
    public function storeWithoutExif(UploadedFile $file, string $directory = 'reports'): array
    {
        $realPath = $file->getRealPath();
        $raw = $realPath ? file_get_contents($realPath) : false;
        $imageInfo = $raw !== false ? @getimagesizefromstring($raw) : false;
        $width = $imageInfo[0] ?? null;
        $height = $imageInfo[1] ?? null;

        $authenticity = $this->inspectAuthenticity($realPath ?: null);

        if ($raw !== false && function_exists('imagecreatefromstring')) {
            $resource = @imagecreatefromstring($raw);
            if ($resource !== false) {
                ob_start();
                imagejpeg($resource, null, 82);
                $cleanJpeg = ob_get_clean();
                imagedestroy($resource);

                if (is_string($cleanJpeg) && $cleanJpeg !== '') {
                    $path = "{$directory}/" . Str::uuid() . '.jpg';
                    Storage::disk('public')->put($path, $cleanJpeg);

                    return [
                        'url' => asset('storage/' . $path),
                        'width' => $width,
                        'height' => $height,
                        'authenticity_status' => $authenticity['status'],
                        'authenticity_note' => $authenticity['note'],
                    ];
                }
            }
        }

        $extension = strtolower($file->getClientOriginalExtension() ?: 'jpg');
        if ($raw !== false && in_array($extension, ['jpg', 'jpeg'], true)) {
            $raw = $this->stripJpegMetadata($raw);
            $extension = 'jpg';
        }

        $path = "{$directory}/" . Str::uuid() . '.' . $extension;
        Storage::disk('public')->put($path, $raw !== false ? $raw : $file->get());

        return [
            'url' => asset('storage/' . $path),
            'width' => $width,
            'height' => $height,
            'authenticity_status' => $authenticity['status'],
            'authenticity_note' => $authenticity['note'],
        ];
    }

    /**
     * Inspect EXIF metadata before stripping to classify photo authenticity.
     *
     * @return array{status: string, note: string}
     */
    private function inspectAuthenticity(?string $filePath): array
    {
        if (!$filePath || !function_exists('exif_read_data')) {
            return [
                'status' => 'no_exif',
                'note' => 'Tanpa metadata kamera (perlu verifikasi visual moderator).',
            ];
        }

        $exif = @exif_read_data($filePath, null, true);
        if (!is_array($exif)) {
            return [
                'status' => 'no_exif',
                'note' => 'Tidak ada metadata kamera (kemungkinan hasil kompresi WhatsApp, tangkapan layar, atau gambar unduhan).',
            ];
        }

        $software = strtolower((string) ($exif['IFD0']['Software'] ?? $exif['EXIF']['ProcessingSoftware'] ?? ''));
        $description = strtolower((string) ($exif['IFD0']['ImageDescription'] ?? ''));
        $combinedText = trim($software . ' ' . $description);

        $editKeywords = [
            'photoshop',
            'gimp',
            'canva',
            'lightroom',
            'snapseed',
            'picsart',
            'midjourney',
            'dall-e',
            'stable diffusion',
            'generative',
            'ai',
        ];

        foreach ($editKeywords as $keyword) {
            if ($combinedText !== '' && str_contains($combinedText, $keyword)) {
                return [
                    'status' => 'suspected_edited',
                    'note' => 'Terindikasi diedit atau dibuat oleh perangkat lunak pengolah gambar.',
                ];
            }
        }

        $make = trim((string) ($exif['IFD0']['Make'] ?? ''));
        $model = trim((string) ($exif['IFD0']['Model'] ?? ''));
        $dateOriginal = trim((string) ($exif['EXIF']['DateTimeOriginal'] ?? ''));

        if ($make !== '' || $model !== '' || $dateOriginal !== '') {
            $camera = trim("{$make} {$model}");
            $detail = $camera !== '' ? " ({$camera})" : '';

            return [
                'status' => 'verified_camera',
                'note' => "Terdeteksi metadata kamera asli{$detail}; EXIF telah dihapus demi privasi.",
            ];
        }

        return [
            'status' => 'no_exif',
            'note' => 'Metadata kamera tidak lengkap; perlu verifikasi moderator.',
        ];
    }

    /**
     * Remove APP1..APP15 (EXIF/XMP/IPTC) and COM segments from a JPEG binary.
     */
    private function stripJpegMetadata(string $data): string
    {
        if (strlen($data) < 4 || substr($data, 0, 2) !== "\xFF\xD8") {
            return $data;
        }

        $out = "\xFF\xD8";
        $len = strlen($data);
        $pos = 2;

        while ($pos < $len - 1) {
            if ($data[$pos] !== "\xFF") {
                $out .= substr($data, $pos);
                break;
            }

            $marker = ord($data[$pos + 1]);

            if ($marker === 0xDA) {
                $out .= substr($data, $pos);
                break;
            }

            if ($marker === 0xD9) {
                $out .= "\xFF\xD9";
                break;
            }

            if ($marker === 0x00 || ($marker >= 0xD0 && $marker <= 0xD7)) {
                $out .= substr($data, $pos, 2);
                $pos += 2;
                continue;
            }

            if ($pos + 3 >= $len) {
                break;
            }

            $segLen = unpack('n', substr($data, $pos + 2, 2))[1];
            if ($segLen < 2 || $pos + 2 + $segLen > $len) {
                $out .= substr($data, $pos);
                break;
            }

            $isMetadata = ($marker >= 0xE1 && $marker <= 0xEF) || $marker === 0xFE;
            if (!$isMetadata) {
                $out .= substr($data, $pos, 2 + $segLen);
            }

            $pos += 2 + $segLen;
        }

        return $out;
    }
}
