<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class UserController extends Controller
{
    public function index()
    {
        $users = User::select('id', 'employee_number', 'name', 'department', 'email', 'is_admin', 'role')
            ->orderBy('employee_number', 'asc')
            ->orderBy('id', 'asc')
            ->get();

        return Inertia::render('Users/Index', [
            'users' => $users,
        ]);
    }

    public function store(Request $request)
    {
        $hasAnyPasswordInput = $request->filled('current_password')
            || $request->filled('password')
            || $request->filled('password_confirmation');

        $rules = [
            'employee_number' => [
                'required',
                'string',
                'max:50',
                Rule::unique(User::class, 'employee_number'),
            ],
            'name' => ['required', 'string', 'max:255'],
            'department' => ['required', 'string', 'in:システム部,総務部,営業部,開発部,製造部'],
            'email' => [
                'required',
                'email',
                'max:255',
                Rule::unique(User::class, 'email'),
            ],
            'role' => ['required', 'string', 'in:Class_NA,Class_K,Class_B'],
        ];

        if ($hasAnyPasswordInput) {
            $rules['password'] = ['required', 'string', 'min:8'];
            $rules['password_confirmation'] = ['required', 'string', 'same:password'];
        }

        $validated = $request->validate($rules, [
            'password.required' => '新しいパスワードを入力してください。',
            'password.min' => '新しいパスワードは8文字以上で入力してください。',
            'password_confirmation.required' => '新しいパスワードの再入力を入力してください。',
            'password_confirmation.same' => '新しいパスワードと新しいパスワードの再入力が一致しません。',
        ]);

        // 所属が「システム部」なら is_admin = 1、それ以外は 0
        $isAdmin = ($validated['department'] === 'システム部') ? 1 : 0;

        $plainPassword = $hasAnyPasswordInput
            ? $validated['password']
            : 'Passw0rd!';

        User::create([
            'employee_number' => $validated['employee_number'],
            'name' => $validated['name'],
            'department' => $validated['department'],
            'email' => $validated['email'],
            'password' => Hash::make($plainPassword),
            'is_admin' => $isAdmin,
            'role' => $validated['role'],
        ]);

        return redirect()->route('users.index');
    }

    public function update(Request $request, User $user)
    {
        $hasAnyPasswordInput = $request->filled('current_password')
            || $request->filled('password')
            || $request->filled('password_confirmation');

        $rules = [
            'employee_number' => [
                'required',
                'string',
                'max:50',
                Rule::unique(User::class, 'employee_number')->ignore($user->id),
            ],
            'name' => ['required', 'string', 'max:255'],
            'department' => ['required', 'string', 'in:システム部,総務部,営業部,開発部,製造部'],
            'email' => [
                'required',
                'email',
                'max:255',
                Rule::unique(User::class, 'email')->ignore($user->id),
            ],
            'role' => ['required', 'string', 'in:Class_NA,Class_K,Class_B'],
        ];

        if ($hasAnyPasswordInput) {
            $rules['current_password'] = ['required', 'string'];
            $rules['password'] = ['required', 'string', 'min:8'];
            $rules['password_confirmation'] = ['required', 'string', 'same:password'];
        }

        $validated = $request->validate($rules, [
            'current_password.required' => '現在のパスワードを入力してください。',
            'password.required' => '新しいパスワードを入力してください。',
            'password.min' => '新しいパスワードは8文字以上で入力してください。',
            'password_confirmation.required' => '新しいパスワードの再入力を入力してください。',
            'password_confirmation.same' => '新しいパスワードと新しいパスワードの再入力が一致しません。',
        ]);

        if ($hasAnyPasswordInput) {
            if (empty($user->password) || !Hash::check($validated['current_password'], $user->password)) {
                return back()
                    ->withErrors([
                        'current_password' => '現在のパスワードが正しくありません。',
                    ])
                    ->withInput();
            }
        }

        // 部署変更に伴い is_admin も自動更新
        $isAdmin = ($validated['department'] === 'システム部') ? 1 : 0;

        $user->fill([
            'employee_number' => $validated['employee_number'],
            'name' => $validated['name'],
            'department' => $validated['department'],
            'email' => $validated['email'],
            'is_admin' => $isAdmin,
            'role' => $validated['role'],
        ]);

        if ($hasAnyPasswordInput) {
            $user->password = Hash::make($validated['password']);
        }

        $user->save();

        return redirect()->route('users.index');
    }

    public function destroy(User $user)
    {
        $user->delete();

        return redirect()->route('users.index');
    }
}