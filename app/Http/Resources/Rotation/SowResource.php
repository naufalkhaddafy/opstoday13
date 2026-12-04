<?php

namespace App\Http\Resources\Rotation;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SowResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->resource->id,
            'code' => $this->resource->code,
            'title' => $this->resource->title,
            'department' => $this->resource->department,
            'pic_user_id' => $this->resource->pic_user_id,
            'pic_user' => $this->whenLoaded('picUser', fn () => $this->resource->picUser ? [
                'id' => $this->resource->picUser->id,
                'name' => $this->resource->picUser->name,
                'phone_number' => $this->resource->picUser->phone_number,
            ] : null),
            'required_skills' => $this->resource->required_skills ?? [],
            'is_active' => $this->resource->is_active,
        ];
    }
}
