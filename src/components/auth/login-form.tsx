"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { Loader2 } from "lucide-react"

import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
})

type LoginValues = z.infer<typeof loginSchema>

interface LoginFormProps {
  role: "admin" | "teacher" | "student"
  title: string
  description: string
}

export function LoginForm({ role, title, description }: LoginFormProps) {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) })

  async function onSubmit(values: LoginValues) {
    setIsSubmitting(true)
    try {
      const supabase = createClient()
      const { data, error } = await supabase.auth.signInWithPassword(values)

      if (error) {
        toast.error("Login failed", { description: error.message })
        return
      }

      const userRole = data.user?.user_metadata?.role
      if (userRole !== role) {
        toast.error("Access denied", { description: `This login is only for ${role} accounts.` })
        await supabase.auth.signOut()
        return
      }

      toast.success("Signed in successfully")
      router.push(`/${role}/dashboard`)
      router.refresh()
    } catch {
      toast.error("Something went wrong", { description: "Please try again." })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" placeholder="you@example.com" {...register("email")} aria-invalid={!!errors.email} />
              {errors.email && <p className="text-destructive text-sm">{errors.email.message}</p>}
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" placeholder="••••••••" {...register("password")} aria-invalid={!!errors.password} />
              {errors.password && <p className="text-destructive text-sm">{errors.password.message}</p>}
            </div>
            <Button type="submit" className="mt-2" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="animate-spin" />}
              Sign In
            </Button>
            <a
              href="/login/forgot-password"
              className="text-muted-foreground text-center text-sm underline-offset-4 hover:underline"
            >
              Forgot your password?
            </a>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
