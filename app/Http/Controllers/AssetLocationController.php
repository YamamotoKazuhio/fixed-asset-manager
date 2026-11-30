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
        $userDepartment = (string) ($user?->department ?? '');

        $query = AssetLocation::with('asset');

        if (!$isAdmin) {
            if ($userDepartment !== '') {
                $query->where(function ($q) use ($userDepartment) {
                    $q->where('new_department', $userDepartment)
                        ->orWhere('previous_department', $userDepartment)
                        ->orWhereHas('asset', function ($assetQuery) use ($userDepartment) {
                            $assetQuery->where('department', $userDepartment);
                        });
                });
            } else {
                $query->whereRaw('1 = 0');
            }
        } elseif ($request->filled('department')) {
            $dept = trim((string) $request->input('department'));
            $query->where(function ($q) use ($dept) {
                $q->where('new_department', $dept)
                    ->orWhere('previous_department', $dept)
                    ->orWhereHas('asset', function ($assetQuery) use ($dept) {
                        $assetQuery->where('department', $dept);
                    });
            });
        }

        if ($request->filled('asset_code')) {
            $code = trim((string) $request->input('asset_code'));
            $query->whereHas('asset', function ($assetQuery) use ($code) {
                $assetQuery->where('asset_code', 'like', '%' . $code . '%');
            });
        }

        if ($request->filled('asset_name')) {
            $name = trim((string) $request->input('asset_name'));
            $query->whereHas('asset', function ($assetQuery) use ($name) {
                $assetQuery->where('name', 'like', '%' . $name . '%');
            });
        }

        return $query;
    }

    public function index(Request $request)
    {
        $user = $request->user();
        $isAdmin = $this->isAdminUser($user);
        $userDepartment = (string) ($user?->department ?? '');

        $locations = $this->getFilteredLocationsQuery($request)
            ->latest('moved_date')
            ->latest('id')
            ->paginate(10)
            ->withQueryString();

        $assetsQuery = Asset::orderBy('asset_code', 'asc');
        if (!$isAdmin) {
            if ($userDepartment !== '') {
                $assetsQuery->where('department', $userDepartment);
            } else {
                $assetsQuery->whereRaw('1 = 0');
            }
        }
        $assets = $assetsQuery->get();

        $departments = $isAdmin
            ? Asset::whereNotNull('department')
                ->where('department', '!=', '')
                ->distinct()
                ->orderBy('department', 'asc')
                ->pluck('department')
                ->values()
            : collect($userDepartment !== '' ? [$userDepartment] : []);

        return Inertia::render('Assets/Locations', [
            'locations' => $locations,
            'assets' => $assets,
            'departments' => $departments,
            'filters' => [
                'asset_code' => (string) $request->input('asset_code', ''),
                'asset_name' => (string) $request->input('asset_name', ''),
                'department' => $isAdmin ? (string) $request->input('department', '') : $userDepartment,
            ],
            'filterInfo' => [
                'is_admin' => $isAdmin ? 1 : 0,
                'department' => $userDepartment,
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
        $locations = $this->getFilteredLocationsQuery($request)
            ->latest('moved_date')
            ->latest('id')
            ->get();

        $headers = [
            "Content-Type" => "text/csv; charset=UTF-8",
            "Content-Disposition" => "attachment; filename=\"$filename\"",
        ];

        $callback = function () use ($locations) {
            $file = fopen('php://output', 'w');
            fprintf($file, chr(0xEF) . chr(0xBB) . chr(0xBF));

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