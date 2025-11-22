'use client';

import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Sparkles } from 'lucide-react';

type Suggestion = { courseName: string; universityName: string; matchScore: number; rationale: string };

export default function RecommendationsPage() {
  const [topics, setTopics] = useState('AI, Data');
  const [skill, setSkill] = useState('beginner');
  const [items, setItems] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);

  async function run() {
    setLoading(true);
    const resp = await fetch('http://localhost:4002/api/recommendations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topics: topics.split(',').map(s => s.trim()).filter(Boolean), skillLevel: skill })
    });
    const data = await resp.json();
    setItems(data.suggestions || []);
    setLoading(false);
  }

  return (
    <div className="container mx-auto py-12 px-4">
      <h1 className="font-headline text-4xl font-bold mb-4 text-primary">Recommendations</h1>
      <div className="flex gap-2 mb-6">
        <Input value={topics} onChange={(e) => setTopics(e.target.value)} placeholder="Topics (comma-separated)" />
        <Input value={skill} onChange={(e) => setSkill(e.target.value)} placeholder="Skill level" />
        <Button onClick={run} disabled={loading}>
          <Sparkles className="mr-2 h-4 w-4" /> Recommend
        </Button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {items.map((s, idx) => (
          <Card key={idx}>
            <CardHeader>
              <CardTitle className="font-headline text-2xl text-primary">{s.courseName}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm">{s.universityName}</p>
              <p className="text-sm">Match: {(s.matchScore * 100).toFixed(0)}%</p>
              <p className="text-muted-foreground mt-2">{s.rationale}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
