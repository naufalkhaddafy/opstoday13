<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\Admin\ApiDocumentationResource;
use App\Repositories\Contracts\CompanyRepositoryInterface;
use App\Services\Api\OpenApiSpecBuilder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ApiDocumentationController extends Controller
{
    public function __construct(
        private readonly CompanyRepositoryInterface $companies,
        private readonly OpenApiSpecBuilder $specBuilder,
    ) {}

    public function index(Request $request): Response
    {
        $payload = ApiDocumentationResource::make([
            'base_url' => url('/api/v1'),
            'timezone' => (string) config('app.timezone', 'Asia/Makassar'),
            'companies' => $this->companies->all(),
        ])->resolve($request);

        return Inertia::render('admin/api-docs/Index', $payload);
    }

    public function spec(Request $request): JsonResponse
    {
        $spec = $this->specBuilder->build(url('/api/v1'));
        $headers = [];

        if ($request->boolean('download')) {
            $headers['Content-Disposition'] = 'attachment; filename="opstoday-open-api-v1.json"';
        }

        return response()->json($spec, 200, $headers, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
    }
}
