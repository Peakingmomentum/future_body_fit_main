import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, CartesianGrid } from 'recharts';
import { format, startOfWeek, subWeeks } from 'date-fns';
import { TrendingDown } from 'lucide-react';
import { WorkoutLog } from '@/hooks/useWorkoutLogs';
import { ProgressPhoto } from '@/hooks/useProgressPhotos';

interface Props {
  logs: WorkoutLog[];
  photos: ProgressPhoto[];
  startWeight?: number | null;
  goalWeight?: number | null;
  startDate?: string | null;
}

// Weight trend from check-ins plus completed sessions per week.
export function ProgressHistory({ logs, photos, startWeight, goalWeight, startDate }: Props) {
  const weights = [
    ...(startWeight && startDate ? [{ date: startDate, weight: Number(startWeight) }] : []),
    ...photos.filter((p) => p.weight_at_time).map((p) => ({ date: p.photo_date, weight: Number(p.weight_at_time) })),
  ]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((w) => ({ ...w, label: format(new Date(w.date + 'T12:00:00'), 'MMM d') }));

  const weeks = Array.from({ length: 8 }, (_, i) => {
    const ws = startOfWeek(subWeeks(new Date(), 7 - i), { weekStartsOn: 1 });
    const key = format(ws, 'yyyy-MM-dd');
    const next = format(startOfWeek(subWeeks(new Date(), 6 - i), { weekStartsOn: 1 }), 'yyyy-MM-dd');
    return {
      label: format(ws, 'MMM d'),
      sessions: logs.filter((l) => l.completed && l.workout_date >= key && l.workout_date < next).length,
    };
  });

  const latest = weights[weights.length - 1]?.weight;
  const lost = startWeight && latest ? Math.round((Number(startWeight) - latest) * 10) / 10 : null;

  return (
    <Card className="glass border-border/50 mb-8">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingDown className="w-5 h-5 text-primary" />
          Progress History
          {lost !== null && lost > 0 && (
            <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded-full ml-2">−{lost} lbs so far</span>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="grid md:grid-cols-2 gap-6">
        <div>
          <p className="text-sm text-muted-foreground mb-2">Weight check-ins{goalWeight ? ` · goal ${goalWeight} lbs` : ''}</p>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weights} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis domain={['dataMin - 5', 'dataMax + 3']} tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }} />
                <Line type="monotone" dataKey="weight" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div>
          <p className="text-sm text-muted-foreground mb-2">Completed workouts per week</p>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeks} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }} />
                <Bar dataKey="sessions" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
