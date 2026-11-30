<?php

namespace App\Http\Controllers;

use App\Models\AssetLocation;
use App\Models\Asset;
use Illuminate\Http\Request;
use Inertia\Inertia;

class AssetLocationController extends Controller
{
    private function isAdminUser($user): bool
    {
        return $user && (int) $user->is_admin === 1;
    }

    private function getFilteredLocationsQuery(Request $request)
    {
        $user = $request->user();
        $isAdmin = $this->isAdminUser($user);

        $query = AssetLocation::with('asset')->latest();

        if (!$isAdmin) {
            $department = (string) ($user?->department ?? '');
            if ($department !== '') {
                $query->where(function ($q) use ($department) {
                    $q->where('new_department', $department)
                        ->orWhere('previous_department', $department)
                        ->orWhereHas('asset', function ($assetQuery) use ($department) {
                            $assetQuery->where('department', $department);
                        });
                });
            } else {
                $query->whereRaw('1 = 0');
            }
        }

        return $query;
    }

    private function getFilteredAssets(Request $request)
    {
        $user = $request->user();
        $isAdmin = $this->isAdminUser($user);

        $query = Asset::query()->orderBy('asset_code', 'asc');

        if (!$isAdmin) {
            $department = (string) ($user?->department ?? '');
            if ($department !== '') {
                $query->where('department', $department);
            } else {
                $query->whereRaw('1 = 0');
            }
        }

        return $query->get();
    }

    public function index(Request $request)
    {
        $user = $request->user();
        $isAdmin = $this->isAdminUser($user);

        $locations = $this->getFilteredLocationsQuery($request)->get();
        $assets = $this->getFilteredAssets($request);

        return Inertia::render('Assets/Locations', [
            'locations' => $locations,
            'assets' => $assets,
            'filterInfo' => [
                'is_admin' => $isAdmin ? 1 : 0,
                'department' => $user?->department ?? '',
            ],
        ]);
    }

    public function store(Request $request)
    {
        // 変更後が空欄の場合、変更前の値を自動でフォールバックしてセットする
        $request->merge([
            'new_department' => $request->input('new_department') ?: $request->input('previous_department'),
            'new_location' => $request->input('new_location') ?: $request->input('previous_location'),
        ]);

        $validated = $request->validate([
            'asset_id' => 'required|exists:assets,id',
            'previous_department' => 'nullable|string|max:255',
            'new_department' => 'required|string|max:255',
            'previous_location' => 'nullable|string|max:255',
            'new_location' => 'required|string|max:255',
            'moved_date' => 'required|date',
            'reason' => 'nullable|string',
        ]);

        AssetLocation::create($validated);

        return redirect()->route('assets.locations');
    }

    public function update(Request $request, AssetLocation $location)
    {
        // 編集時も同様に変更後が空欄の場合は変更前の値をセットする
        $request->merge([
            'new_department' => $request->input('new_department') ?: $request->input('previous_department'),
            'new_location' => $request->input('new_location') ?: $request->input('previous_location'),
        ]);

        $validated = $request->validate([
            'asset_id' => 'required|exists:assets,id',
            'previous_department' => 'nullable|string|max:255',
            'new_department' => 'required|string|max:255',
            'previous_location' => 'nullable|string|max:255',
            'new_location' => 'required|string|max:255',
            'moved_date' => 'required|date',
            'reason' => 'nullable|string',
        ]);

        $location->update($validated);

        return redirect()->route('assets.locations');
    }

    public function destroy(AssetLocation $location)
    {
        $location->delete();
        return redirect()->route('assets.locations');
    }

    public function export(Request $request)
    {
        $filename = 'asset_locations_' . date('Ymd_His') . '.csv';
        $locations = $this->getFilteredLocationsQuery($request)->get();

        $headers = [
            "Content-Type" => "text/csv; charset=UTF-8",
            "Content-Disposition" => "attachment; filename=\"$filename\"",
        ];

        $callback = function() use ($locations) {
            $file = fopen('php://output', 'w');
            fprintf($file, chr(0xEF).chr(0xBB).chr(0xBF));

            fputcsv($file, ['移動日', '資産番号', '資産名', '管理部署', '設置場所', '備考']);

            foreach ($locations as $loc) {
                fputcsv($file, [
                    $loc->moved_date,
                    $loc->asset?->asset_code,
                    $loc->asset?->name,
                    $loc->new_department,
                    $loc->new_location,
                    $loc->reason,
                ]);
            }
            fclose($file);
        };

        return response()->stream($callback, 200, $headers);
    }

    public function import(Request $request)
    {
        $request->validate([
            'file' => 'required|file|mimes:csv,txt,xlsx,xls',
        ]);

        // 必要に応じてインポート処理を実装

        return redirect()->route('assets.locations');
    }
}