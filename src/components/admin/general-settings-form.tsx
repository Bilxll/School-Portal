"use client"

import * as React from "react"
import { useActionState } from "react"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"

import { createClient } from "@/lib/supabase/client"
import { updateGeneralSettingsAction } from "@/app/actions/settings"
import type { FormActionResult } from "@/lib/action-types"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

interface Props {
  schoolName: string
  address: string | null
  phone: string | null
  email: string | null
  website: string | null
  logoUrl: string | null
}

const initialState: FormActionResult = { error: null, success: false }

export function GeneralSettingsForm({ schoolName, address, phone, email, website, logoUrl }: Props) {
  const [state, formAction, isPending] = useActionState(updateGeneralSettingsAction, initialState)
  const [preview, setPreview] = React.useState(logoUrl)
  const [uploadedPath, setUploadedPath] = React.useState("")
  const [isUploading, setIsUploading] = React.useState(false)

  React.useEffect(() => {
    if (state.success) toast.success("Settings saved")
    else if (state.error) toast.error(state.error)
  }, [state])

  async function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setIsUploading(true)
    try {
      const supabase = createClient()
      const path = `logo-${Date.now()}.${file.name.split(".").pop()}`
      const { error } = await supabase.storage.from("branding").upload(path, file, { upsert: true })
      if (error) {
        toast.error("Upload failed: " + error.message)
        return
      }
      const { data } = supabase.storage.from("branding").getPublicUrl(path)
      setUploadedPath(data.publicUrl)
      setPreview(data.publicUrl)
      toast.success("Logo uploaded")
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>School Information</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="flex flex-col gap-4">
          <input type="hidden" name="logoUrl" value={uploadedPath} />

          <div className="flex items-center gap-4">
            <Avatar className="size-16 rounded-md">
              {preview && <AvatarImage src={preview} alt="School logo" className="object-contain" />}
              <AvatarFallback className="rounded-md">LOGO</AvatarFallback>
            </Avatar>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="logo">School logo</Label>
              <Input id="logo" type="file" accept="image/*" onChange={handleLogoChange} className="max-w-64" />
              {isUploading && <p className="text-muted-foreground flex items-center gap-1 text-xs"><Loader2 className="size-3 animate-spin" /> Uploading…</p>}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="schoolName">School name</Label>
            <Input id="schoolName" name="schoolName" defaultValue={schoolName} required />
            {state.fieldErrors?.schoolName && <p className="text-destructive text-xs">{state.fieldErrors.schoolName[0]}</p>}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="address">Address</Label>
            <Input id="address" name="address" defaultValue={address ?? ""} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" name="phone" defaultValue={phone ?? ""} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" defaultValue={email ?? ""} />
              {state.fieldErrors?.email && <p className="text-destructive text-xs">{state.fieldErrors.email[0]}</p>}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="website">Website</Label>
            <Input id="website" name="website" defaultValue={website ?? ""} placeholder="https://…" />
          </div>

          <Button type="submit" disabled={isPending || isUploading} className="self-start">
            {isPending && <Loader2 className="animate-spin" />}
            Save
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
