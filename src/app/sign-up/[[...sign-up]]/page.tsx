import { SignUp } from "@clerk/nextjs";
import { FinTrackLogo } from "@/components/ui/fintrack-logo";

export default function SignUpPage() {
  return (
    <div className="min-h-screen flex">
      {/* Left branding panel — hidden on mobile */}
      <div className="hidden lg:flex lg:w-1/2 bg-hero-gradient relative flex-col items-center justify-center p-12 overflow-hidden">
        {/* Ambient glow */}
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[500px] h-[500px] bg-primary/15 rounded-full blur-[120px] pointer-events-none" />

        <div className="relative z-10 max-w-md text-center">
          <div className="flex items-center justify-center gap-3 mb-8">
            <FinTrackLogo size={60} />
            <span className="text-3xl font-bold text-foreground">FinTrack</span>
          </div>

          <h1 className="text-4xl font-bold text-foreground mb-4">
            Create your account
          </h1>
          <p className="text-lg text-muted-foreground mb-12">
            Start tracking your finances with AI-powered insights. Free forever,
            upgrade anytime.
          </p>

          {/* Testimonial card */}
          <div className="glass-card p-6 text-left">
            <p className="text-sm text-muted-foreground leading-relaxed mb-4">
              &ldquo;Setting up took less than 2 minutes. Within a week, FinTrack
              had mapped all my subscriptions and found $340 in annual savings.&rdquo;
            </p>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold text-primary">
                MR
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">Mike R.</p>
                <p className="text-xs text-muted-foreground">Business user</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right panel — Clerk sign-up */}
      <div className="flex-1 flex items-center justify-center p-6 bg-background">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="flex items-center justify-center gap-2 mb-8 lg:hidden">
            <FinTrackLogo size={40} />
            <span className="text-lg font-bold text-foreground">FinTrack</span>
          </div>

          <div className="flex justify-center">
            <SignUp
              appearance={{
                elements: {
                  rootBox: "w-full",
                  cardBox: "w-full shadow-none",
                  card: "bg-card/60 backdrop-blur-xl border border-primary/10 shadow-none",
                },
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
