'use client';

import { useEffect, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import CourseCard from '@/components/course-card';
import { Search } from 'lucide-react';
import { useApp } from '@/lib/state';

type CourseItem = {
  id: string;
  course_id: string;
  title: string;
  description: string;
  category: string;
  instructor: string;
  duration: string;
};

export default function CoursesPage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CourseItem[]>([]);
  const [loading, setLoading] = useState(false);
  const { getCachedSearch, setCachedSearch } = useApp();

  async function search() {
    setLoading(true);
    const url = new URL('http://localhost:4003/api/courses/search');
    if (query) url.searchParams.set('q', query);
    const key = url.toString();
    const cached = getCachedSearch(key);
    if (cached) {
      setResults(cached as CourseItem[]);
      setLoading(false);
      return;
    }
    const resp = await fetch(key);
    const data = await resp.json();
    const arr = (data.results || []) as CourseItem[];
    setResults(arr);
    setCachedSearch(key, arr);
    setLoading(false);
  }

  useEffect(() => { search(); }, []);

  return (
    <div className="container mx-auto py-12 px-4">
      <h1 className="font-headline text-4xl font-bold mb-4 text-primary">Courses</h1>
      <div className="flex gap-2 mb-6">
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search courses" />
        <Button onClick={search} disabled={loading}>
          <Search className="mr-2 h-4 w-4" /> Search
        </Button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {results.map((r) => (
          <CourseCard key={r.id} course={{
            uniqueId: r.course_id || r.id,
            courseName: r.title,
            courseCode: r.course_id || 'N/A',
            universityCode: 'N/A',
            universityName: 'N/A',
            departmentSchool: 'N/A',
            disciplineMajor: r.category || 'N/A',
            specialization: '',
            courseLevel: 'Undergraduate',
            overviewDescription: r.description || 'N/A',
            summary: 'N/A',
            prerequisites: [],
            learningOutcomes: [],
            teachingMethodology: 'N/A',
            assessmentMethods: [],
            credits: 0,
            durationMonths: parseInt(r.duration || '0') || 0,
            languageOfInstruction: 'English',
            syllabusUrl: '',
            keywords: [],
            professorName: '',
            professorEmail: '',
            officeLocation: '',
            openForIntake: '',
            admissionOpenYears: '2025',
            attendanceType: 'Full-time',
            firstYearTuitionFee: 0,
            totalTuitionFee: 0,
            tuitionFeeCurrency: 'USD',
            applicationFeeAmount: 0,
            applicationFeeCurrency: 'USD',
            applicationFeeWaived: false,
            requiredApplicationMaterials: 'N/A',
            twelfthGradeRequirement: '',
            undergraduateDegreeRequirement: '',
            minimumIELTSScore: undefined,
            minimumTOEFLScore: undefined,
            minimumPTEScore: undefined,
            minimumDuolingoScore: undefined,
            minimumCambridgeEnglishScore: undefined,
            otherEnglishTestsAccepted: undefined,
            greRequired: false,
            greScore: undefined,
            gmatRequired: false,
            gmatScore: undefined,
            satRequired: false,
            satScore: undefined,
            actRequired: false,
            actScore: undefined,
            waiverOptions: undefined,
            partnerCourse: false,
            ftRanking2024: undefined,
            acceptanceRate: undefined,
            domesticApplicationDeadline: '2025-12-31',
            internationalApplicationDeadline: '2025-12-31',
            courseUrl: `/courses/${r.course_id || r.id}`,
          }} />
        ))}
      </div>
    </div>
  );
}
