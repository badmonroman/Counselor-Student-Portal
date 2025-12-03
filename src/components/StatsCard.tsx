import { LucideIcon } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

interface StatsCardProps {
  title: string;
  value: number;
  icon: LucideIcon;
  progress?: number;
  progressLabel?: string;
}

const StatsCard = ({ title, value, icon: Icon, progress, progressLabel }: StatsCardProps) => {
  return (
    <Card className="group relative border-0 shadow-lg hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 bg-gradient-card overflow-hidden animate-fade-in">
      {/* Gradient overlay on hover */}
      <div className="absolute inset-0 bg-gradient-primary opacity-0 group-hover:opacity-5 transition-opacity duration-300" />

      <CardHeader className="pb-2 relative z-10">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-muted-foreground tracking-wide">{title}</p>
          <div className="h-12 w-12 rounded-xl bg-gradient-primary flex items-center justify-center shadow-md group-hover:scale-110 transition-transform duration-300">
            <Icon className="h-6 w-6 text-white" />
          </div>
        </div>
      </CardHeader>
      <CardContent className="relative z-10">
        <div className="text-5xl font-bold mb-4 bg-gradient-primary bg-clip-text text-transparent">{value}</div>
        {progress !== undefined && (
          <div className="space-y-2">
            <Progress value={progress} className="h-2.5 shadow-sm" />
            {progressLabel && (
              <p className="text-xs font-medium text-muted-foreground">{progressLabel}</p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default StatsCard;
