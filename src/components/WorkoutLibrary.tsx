import { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { BookOpen, ChevronDown, ChevronUp, Clock, Flame, Play } from 'lucide-react';
import { curatedWorkouts, toGeneratedWorkout } from '@/demo/demoData';
import { GeneratedWorkout, WorkoutLog } from '@/hooks/useWorkoutLogs';

interface WorkoutLibraryProps {
  onStart: (workout: GeneratedWorkout) => Promise<WorkoutLog | null>;
}

// Browse the full curated workout catalogue and start any session.
export function WorkoutLibrary({ onStart }: WorkoutLibraryProps) {
  const [type, setType] = useState('All');
  const [search, setSearch] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [startingId, setStartingId] = useState<string | null>(null);

  const types = useMemo(() => ['All', ...Array.from(new Set(curatedWorkouts.map((w) => w.type)))], []);
  const list = curatedWorkouts.filter(
    (w) =>
      (type === 'All' || w.type === type) &&
      (!search || `${w.title} ${w.goal} ${w.equipment}`.toLowerCase().includes(search.toLowerCase())),
  );

  const start = async (id: string) => {
    const w = curatedWorkouts.find((x) => x.id === id);
    if (!w) return;
    setStartingId(id);
    await onStart(toGeneratedWorkout(w));
    setStartingId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <Card className="glass border-border/50">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-primary" />
          Workout Library
          <span className="text-sm font-normal text-muted-foreground">({curatedWorkouts.length} programs)</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <Input placeholder="Search workouts, goals, equipment…" value={search} onChange={(e) => setSearch(e.target.value)} className="sm:max-w-xs" />
          <div className="flex flex-wrap gap-2">
            {types.map((t) => (
              <Button key={t} size="sm" variant={t === type ? 'default' : 'outline'} onClick={() => setType(t)} className="h-8">
                {t}
              </Button>
            ))}
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {list.map((w) => {
            const open = openId === w.id;
            const count = w.sections.reduce((a, s) => a + s.exercises.length, 0);
            return (
              <div key={w.id} className="rounded-xl border border-border/60 bg-muted/20 p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-semibold">{w.title}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">{w.goal}</div>
                  </div>
                  <Badge variant="secondary" className="shrink-0">{w.type}</Badge>
                </div>
                <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{w.duration} min</span>
                  <span className="inline-flex items-center gap-1"><Flame className="w-3.5 h-3.5" />{w.intensity}</span>
                  <span>{w.equipment}</span>
                  <span>{count} exercises</span>
                </div>
                {open && (
                  <div className="space-y-3 pt-1">
                    <p className="text-sm italic text-muted-foreground">“{w.coachNote}”</p>
                    {w.sections.map((s) => (
                      <div key={s.name}>
                        <div className="text-xs font-semibold uppercase tracking-wide text-primary">{s.name} <span className="text-muted-foreground normal-case font-normal">· {s.tag}</span></div>
                        <ul className="mt-1 space-y-1">
                          {s.exercises.map((e) => (
                            <li key={e.name} className="text-sm flex justify-between gap-3">
                              <span>{e.name}</span>
                              <span className="text-muted-foreground whitespace-nowrap">{e.sets} × {e.reps}{e.rest && e.rest !== '0' ? ` · rest ${e.rest}` : ''}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" className="gap-1" onClick={() => setOpenId(open ? null : w.id)}>
                    {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    {open ? 'Hide' : 'View'} workout
                  </Button>
                  <Button size="sm" className="gap-1" disabled={startingId === w.id} onClick={() => start(w.id)}>
                    <Play className="w-4 h-4" /> {startingId === w.id ? 'Starting…' : 'Start today'}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
        {list.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">No workouts match that search.</p>}
      </CardContent>
    </Card>
  );
}
