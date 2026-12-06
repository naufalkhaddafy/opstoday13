<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\CheckCommandStatusRequest;
use App\Http\Requests\Admin\TestCommandRequest;
use App\Http\Requests\Admin\TestMailRequest;
use App\Http\Requests\Admin\UpdateSettingRequest;
use App\Http\Resources\Admin\ApiTokenResource;
use App\Http\Resources\Admin\CompanyListResource;
use App\Http\Resources\Admin\SettingsPageResource;
use App\Mail\TestSmtpMail;
use App\Repositories\Contracts\ApiTokenRepositoryInterface;
use App\Repositories\Contracts\CompanyRepositoryInterface;
use App\Repositories\Contracts\SettingRepositoryInterface;
use App\Services\Mail\MailConfigService;
use App\Services\Mail\MailLogRecorder;
use App\Services\System\CommandExecutionService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use Inertia\Inertia;
use Throwable;

class SettingController extends Controller
{
    public function __construct(
        private readonly SettingRepositoryInterface $settings,
        private readonly CommandExecutionService $commandService,
        private readonly MailConfigService $mailConfigService,
        private readonly MailLogRecorder $mailLogRecorder,
        private readonly ApiTokenRepositoryInterface $apiTokens,
        private readonly CompanyRepositoryInterface $companies,
    ) {}

    public function index(Request $request)
    {
        $groupedSettings = $this->settings->getAllGrouped();
        $tokens = $this->apiTokens->listAllForAdmin();
        $companies = $this->companies->all();

        return Inertia::render(
            'admin/settings/Index',
            SettingsPageResource::make([
                'grouped_settings' => $groupedSettings,
                'api_tokens' => ApiTokenResource::collection($tokens)->resolve($request),
                'api_companies' => CompanyListResource::collection($companies)->resolve($request),
            ])->resolve()
        );
    }

    public function update(UpdateSettingRequest $request)
    {
        $validated = $request->validated();

        if (!empty($validated['settings'])) {
            $this->settings->updateMany($validated['settings']);
            $this->mailConfigService->applyFromSettings(true);
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Settings updated successfully.']);

        return back();
    }

    public function testMail(TestMailRequest $request): RedirectResponse
    {
        $recipient = $request->validated('recipient_email');
        $user = $request->user();

        $this->mailConfigService->applyFromSettings(true);

        try {
            Mail::to($recipient)->send(new TestSmtpMail($user->name));
            Inertia::flash('toast', [
                'type' => 'success',
                'message' => "Email uji coba berhasil dikirim ke {$recipient}.",
            ]);

            return back();
        } catch (Throwable $e) {
            $this->mailLogRecorder->markFailed(
                $recipient,
                '[' . config('app.name', 'OpsToday') . '] Uji Coba Konfigurasi SMTP',
                $e->getMessage(),
                TestSmtpMail::class,
                null,
                ['triggered_by' => $user->id, 'test_mail' => true]
            );

            return back()->withErrors([
                'test_mail_recipient' => 'Gagal mengirim email uji coba: ' . $e->getMessage(),
            ]);
        }
    }

    public function testCommand(TestCommandRequest $request)
    {
        $message = $this->commandService->executeCommand($request->validated('command'));

        Inertia::flash('toast', ['type' => 'success', 'message' => $message]);

        return back();
    }

    public function checkCommandStatus(CheckCommandStatusRequest $request)
    {
        $results = $this->commandService->getCommandStatus(
            $request->validated('keys'),
            $request->validated('key') ?? 'ops_backfill'
        );

        return response()->json($results);
    }
}
