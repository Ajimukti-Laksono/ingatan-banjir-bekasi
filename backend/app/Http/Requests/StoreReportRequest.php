<?php

namespace App\Http\Requests;

use App\Models\Report;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreReportRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
            'address_label' => ['nullable', 'string', 'max:255'],
            'depth_category' => ['required', 'string', Rule::in(array_keys(Report::DEPTH_CM_MAP))],
            'road_condition' => ['required', 'string', Rule::in(Report::ROAD_CONDITIONS)],
            'description' => ['nullable', 'string', 'max:1000'],
            'reporter_name' => ['nullable', 'string', 'max:100'],
            'reported_at' => ['nullable', 'date', 'before_or_equal:now'],
        ];
    }

    public function messages(): array
    {
        return [
            'latitude.required' => 'Koordinat lintang (latitude) wajib diisi.',
            'latitude.between' => 'Koordinat lintang tidak valid.',
            'longitude.required' => 'Koordinat bujur (longitude) wajib diisi.',
            'longitude.between' => 'Koordinat bujur tidak valid.',
            'depth_category.required' => 'Kategori ketinggian air wajib dipilih.',
            'depth_category.in' => 'Kategori ketinggian air tidak dikenali.',
            'road_condition.required' => 'Kondisi jalan wajib dipilih.',
            'road_condition.in' => 'Kondisi jalan tidak dikenali.',
            'description.max' => 'Keterangan maksimal 1000 karakter.',
            'reporter_name.max' => 'Nama pelapor maksimal 100 karakter.',
            'reported_at.before_or_equal' => 'Waktu kejadian tidak boleh di masa depan.',
        ];
    }
}
