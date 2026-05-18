import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { CheckCircle, Info, ArrowLeft, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useNavigate } from 'react-router';
import { useAuth } from '../../context/AuthContext';
import { useEmsData } from '../../context/EmsDataContext';
import { isDateInRange, todayISO, yesterdayISO } from '../../lib/dates';

interface EODTaskEntry {
  assignmentId: string;
  projectId: string;
  projectName: string;
  taskId: string;
  taskName: string;
  taskType: 'Measurable' | 'Non-Measurable';
  targetCount?: number;
  targetTimeCount?: number;
  weightage?: number;
  timeSpent: string;
  count: string;
  timeCount: string;
  comment: string;
  existingEntryId?: string;
}

export default function EODReport() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    projects,
    tasks,
    taskAssignments,
    eodEntries,
    submitEODEntries,
    isLoading,
    error,
  } = useEmsData();
  const currentEmployeeId = user?.id;
  const today = todayISO();
  const yesterday = yesterdayISO();

  const [date, setDate] = useState(today);
  const [taskEntries, setTaskEntries] = useState<EODTaskEntry[]>([]);
  const [showSuccess, setShowSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isToday = date === today;
  const isPreviousDay = date === yesterday;

  useEffect(() => {
    const existingEntries = eodEntries.filter(
      entry => entry.employeeId === currentEmployeeId && entry.date === date,
    );

    const myActiveTasks = taskAssignments.filter(
      assignment =>
        assignment.employeeId === currentEmployeeId &&
        assignment.status === 'Active' &&
        isDateInRange(date, assignment.startDate, assignment.endDate),
    );

    const entries: EODTaskEntry[] = myActiveTasks
      .filter((assignment) => {
        const existing = existingEntries.find(entry => entry.taskId === assignment.taskId);
        return isToday || !existing;
      })
      .map((assignment) => {
        const project = projects.find(p => p.id === assignment.projectId);
        const task = tasks.find(t => t.id === assignment.taskId);
        const existing = existingEntries.find(entry => entry.taskId === assignment.taskId);

        return {
          assignmentId: assignment.id,
          projectId: assignment.projectId,
          projectName: project?.name || 'Unassigned Project',
          taskId: assignment.taskId,
          taskName: task?.name || 'Unknown Task',
          taskType: assignment.taskType || task?.type || 'Non-Measurable',
          targetCount:
            assignment.targetCount ??
            (task?.targetCount !== 'N/A' ? task?.targetCount : undefined),
          targetTimeCount:
            assignment.targetTimeCount ??
            (task?.targetTimeCount !== 'N/A' ? task?.targetTimeCount : undefined),
          weightage: assignment.taskWeightage ?? task?.weightage,
          timeSpent: existing?.timeSpent != null ? String(existing.timeSpent) : '',
          count: existing?.count != null ? String(existing.count) : '',
          timeCount: existing?.timeCount != null ? String(existing.timeCount) : '',
          comment: existing?.comment || '',
          existingEntryId: existing?.id,
        };
      });

    setTaskEntries(entries);
  }, [currentEmployeeId, date, eodEntries, isToday, projects, taskAssignments, tasks]);

  const updateTaskEntry = (index: number, field: keyof EODTaskEntry, value: string) => {
    const updated = [...taskEntries];
    updated[index] = { ...updated[index], [field]: value };
    setTaskEntries(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentEmployeeId) {
      toast.error('Unable to identify your employee profile.');
      return;
    }

    if (!isToday && !isPreviousDay) {
      toast.error('EOD can be submitted only for today or for a missed previous day.');
      return;
    }

    if (isPreviousDay && taskEntries.some(entry => entry.existingEntryId)) {
      toast.error('Previous day EOD cannot be edited after submission.');
      return;
    }

    const filledEntries = taskEntries.filter(entry => entry.timeSpent && parseFloat(entry.timeSpent) > 0);

    if (filledEntries.length === 0) {
      toast.error('Please enter time spent for at least one assigned task.');
      return;
    }

    for (const entry of filledEntries) {
      const timeSpent = parseFloat(entry.timeSpent);

      if (timeSpent <= 0 || timeSpent > 24) {
        toast.error(`Invalid time spent for ${entry.taskName}. Must be between 0 and 24 hours.`);
        return;
      }

      if (entry.taskType === 'Measurable') {
        const hasCount = entry.count !== '' && Number(entry.count) >= 0;
        const hasTimeCount = entry.timeCount !== '' && Number(entry.timeCount) >= 0;

        if (!hasCount && !hasTimeCount) {
          toast.error(`Please enter Task Count or Task Duration for measurable task: ${entry.taskName}`);
          return;
        }
      }
    }

    const eodSubmissions = filledEntries.map(entry => ({
      assignmentId: entry.assignmentId,
      projectId: entry.projectId,
      taskId: entry.taskId,
      timeSpent: parseFloat(entry.timeSpent),
      count: entry.count !== '' ? parseInt(entry.count, 10) : null,
      timeCount: entry.timeCount !== '' ? parseFloat(entry.timeCount) : null,
      comment: entry.comment,
      productivity: calculateProductivity(entry),
    }));

    setIsSubmitting(true);

    try {
      await submitEODEntries(currentEmployeeId, date, eodSubmissions);
      setShowSuccess(true);
      toast.success(`EOD Report saved successfully. (${filledEntries.length} task${filledEntries.length > 1 ? 's' : ''})`);

      setTimeout(() => {
        setShowSuccess(false);
        navigate('/employee');
      }, 1200);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to submit EOD report.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const calculateProductivity = (entry: EODTaskEntry): number => {
    const weight = entry.weightage ? entry.weightage / 100 : 1.0;
    let taskScore = 100;

    if (entry.taskType === 'Measurable' && (entry.targetCount || entry.targetTimeCount)) {
      const timeSpent = parseFloat(entry.timeSpent);
      const targetHours = 8;
      let countAchievementRate = 0;
      let timeCountAchievementRate = 0;

      if (entry.targetCount && entry.count && parseInt(entry.count, 10) >= 0) {
        const proratedCountTarget = (entry.targetCount / targetHours) * timeSpent;
        countAchievementRate = proratedCountTarget > 0
          ? (parseInt(entry.count, 10) / proratedCountTarget) * 100
          : 0;
      }

      if (entry.targetTimeCount && entry.timeCount && parseFloat(entry.timeCount) >= 0) {
        const proratedTimeTarget = (entry.targetTimeCount / targetHours) * timeSpent;
        timeCountAchievementRate = proratedTimeTarget > 0
          ? (parseFloat(entry.timeCount) / proratedTimeTarget) * 100
          : 0;
      }

      if (countAchievementRate > 0 && timeCountAchievementRate > 0) {
        taskScore = Math.max(countAchievementRate, timeCountAchievementRate);
      } else if (countAchievementRate > 0) {
        taskScore = countAchievementRate;
      } else if (timeCountAchievementRate > 0) {
        taskScore = timeCountAchievementRate;
      }

      taskScore = Math.min(taskScore, 120);
    }

    return Math.min(Math.round(taskScore * weight), 120);
  };

  const groupedTasks = taskEntries.reduce((groups, entry, index) => {
    if (!groups[entry.projectName]) groups[entry.projectName] = [];
    groups[entry.projectName].push({ ...entry, index });
    return groups;
  }, {} as Record<string, (EODTaskEntry & { index: number })[]>);

  const emptyMessage = !isToday && !isPreviousDay
    ? 'EOD can be submitted only for today or a missed previous day'
    : isPreviousDay
      ? 'No pending tasks remain for the previous day'
      : 'No tasks assigned to you today';

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => navigate('/employee')}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Button>
            <div className="flex-1">
              <h1 className="text-gray-900 mb-1">EOD Report</h1>
              <p className="text-sm text-gray-600">Submit work only for tasks assigned to you</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-6 space-y-6">
        {showSuccess && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-green-600" />
              <p className="text-sm text-green-800"><strong>Success!</strong> Your EOD report has been saved.</p>
            </div>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {isLoading && (
          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <p className="text-sm text-gray-600">Loading assigned tasks...</p>
          </div>
        )}

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start gap-2">
            <Info className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm text-blue-800 mb-1"><strong>EOD Report Guidelines</strong></p>
              <ul className="text-sm text-blue-700 space-y-1 list-disc list-inside">
                <li>Project and task fields are filled from your assigned tasks</li>
                <li>Today entries can be edited on the same day</li>
                <li>A missed previous day can be submitted once</li>
                <li>Filling at least one field in Task Count or Target Duration is mandatory.</li>
              </ul>
            </div>
          </div>
        </div>

        <Card>
          <CardContent className="pt-6">
            <div className="max-w-xs">
              <Input
                label="Date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                min={yesterday}
                max={today}
                required
              />
            </div>
          </CardContent>
        </Card>

        {taskEntries.length === 0 && (
          <Card>
            <CardContent className="py-12 text-center">
              <AlertCircle className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 mb-4">{emptyMessage}</p>
              <Button variant="secondary" onClick={() => navigate('/employee')}>Back to Dashboard</Button>
            </CardContent>
          </Card>
        )}

        {taskEntries.length > 0 && (
          <form onSubmit={handleSubmit} className="space-y-6">
            {Object.entries(groupedTasks).map(([projectName, entries]) => (
              <Card key={projectName}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{projectName}</CardTitle>
                    <Badge variant="info">{entries.length} Task{entries.length > 1 ? 's' : ''}</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    {entries.map((entry) => (
                      <div key={entry.index} className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                        <div className="flex flex-wrap items-center gap-2 mb-4">
                          <h4 className="text-sm text-gray-900 font-medium">{entry.taskName}</h4>
                          {entry.existingEntryId && <Badge variant="success">Saved</Badge>}
                          {entry.taskType === 'Measurable' && (
                            <div className="flex flex-wrap gap-2">
                              <Badge variant="warning" className="text-xs">
                                Target Count: {entry.targetCount ?? 'N/A'}
                              </Badge>
                              <Badge variant="warning" className="text-xs">
                                Target Time: {entry.targetTimeCount != null ? entry.targetTimeCount + ' mins' : 'N/A'}
                              </Badge>
                            </div>
                          )}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                          <div>
                            <label className="block text-xs text-gray-700 mb-1.5">Time Spent (hours) <span className="text-red-500">*</span></label>
                            <input
                              type="number"
                              step="0.5"
                              min="0"
                              max="24"
                              placeholder="0.0"
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400"
                              value={entry.timeSpent}
                              onChange={(e) => updateTaskEntry(entry.index, 'timeSpent', e.target.value)}
                            />
                          </div>

                          {entry.taskType === 'Measurable' && (
                            <div>
                              <label className="block text-xs text-gray-700 mb-1.5">Task Count <span className="text-gray-500">(Optional)</span></label>
                              <input
                                type="number"
                                min="0"
                                placeholder="0"
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400"
                                value={entry.count}
                                onChange={(e) => updateTaskEntry(entry.index, 'count', e.target.value)}
                              />
                            </div>
                          )}

                          {entry.taskType === 'Measurable' && (
                            <div>
                              <label className="block text-xs text-gray-700 mb-1.5">Task Duration (mins) <span className="text-gray-500">(Optional)</span></label>
                              <input
                                type="number"
                                min="0"
                                step="0.1"
                                placeholder="0.0"
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400"
                                value={entry.timeCount}
                                onChange={(e) => updateTaskEntry(entry.index, 'timeCount', e.target.value)}
                              />
                            </div>
                          )}

                          <div className={entry.taskType === 'Measurable' ? '' : 'md:col-span-3'}>
                            <label className="block text-xs text-gray-700 mb-1.5">Comment <span className="text-gray-500">(Optional)</span></label>
                            <input
                              type="text"
                              placeholder="Add a note about this task..."
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400"
                              value={entry.comment}
                              onChange={(e) => updateTaskEntry(entry.index, 'comment', e.target.value)}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}

            <div className="flex items-center gap-3 sticky bottom-6 bg-white p-4 rounded-lg border border-gray-200 shadow-lg">
              <Button type="submit" size="lg" disabled={isSubmitting}>{isSubmitting ? 'Submitting...' : 'Submit EOD Report'}</Button>
              <Button type="button" variant="secondary" size="lg" onClick={() => navigate('/employee')}>Cancel</Button>
              <div className="flex-1 text-right">
                <p className="text-xs text-gray-500">Fill in at least one assigned task to submit</p>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
