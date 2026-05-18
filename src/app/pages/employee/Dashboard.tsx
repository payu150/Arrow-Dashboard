import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { AlertTriangle, FileEdit, Calendar, CheckCircle, LogOut, ExternalLink } from 'lucide-react';
import { useNavigate } from 'react-router';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { useAuth } from '../../context/AuthContext';
import { useEmsData } from '../../context/EmsDataContext';
import { isDateInRange, todayISO, yesterdayISO } from '../../lib/dates';

export default function EmployeeDashboard() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const {
    projects,
    tasks,
    taskAssignments,
    eodEntries,
    attendance,
    isLoading,
    error,
  } = useEmsData();
  const currentEmployeeId = user?.id;
  const [showHistory, setShowHistory] = useState(false);
  const today = todayISO();
  const yesterday = yesterdayISO();
  
  // Get my tasks
  const myTasks = taskAssignments.filter(
    a =>
      a.employeeId === currentEmployeeId &&
      a.status === 'Active' &&
      isDateInRange(today, a.startDate, a.endDate),
  );
  const yesterdayTasks = taskAssignments.filter(
    a =>
      a.employeeId === currentEmployeeId &&
      a.status === 'Active' &&
      isDateInRange(yesterday, a.startDate, a.endDate),
  );
  
  // Get yesterday's submissions for missed EOD validation
  const yesterdayEOD = eodEntries.filter(e => e.employeeId === currentEmployeeId && e.date === yesterday);

  const now = new Date();
  const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const recentEOD = eodEntries.filter((entry) => {
    if (entry.employeeId !== currentEmployeeId) return false;
    const submittedAt = new Date(entry.createdAt || entry.date + 'T23:59:59');
    return submittedAt >= twentyFourHoursAgo && submittedAt <= now;
  });
  
  // Get today's submissions
  const todayEOD = eodEntries.filter(e => e.employeeId === currentEmployeeId && e.date === today);
  
  const todayAttendance = attendance.find(
    a => a.employeeId === currentEmployeeId && a.date === today
  );
  const cannotSubmitToday = todayAttendance?.status === 'Absent' || todayAttendance?.status === 'On Leave';

  // Check if employee was available yesterday
  const yesterdayAttendance = attendance.find(
    a => a.employeeId === currentEmployeeId && a.date === yesterday
  );
  const wasUnavailableYesterday = yesterdayAttendance?.status === 'Absent' || yesterdayAttendance?.status === 'On Leave';
  
  // Check if yesterday's EOD is missing (and employee was available)
  const missingYesterdayEOD = !wasUnavailableYesterday && yesterdayEOD.length === 0 && yesterdayTasks.length > 0;
  
  // Get last 7 days EOD entries for history (changed from 30 days to 7 days)
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const sevenDaysAgoStr = sevenDaysAgo.toISOString().split('T')[0];

  // Filter EOD entries for last 7 days
  const last7DaysEOD = eodEntries.filter(e => {
    if (e.employeeId !== currentEmployeeId) return false;
    const entryDate = new Date(e.date);
    return entryDate >= sevenDaysAgo && entryDate <= new Date();
  });

  // Sort by date descending
  const sortedLast7DaysEOD = [...last7DaysEOD].sort((a, b) =>
    new Date(b.date).getTime() - new Date(a.date).getTime()
  );
  
  const handleSubmitEOD = () => {
    if (cannotSubmitToday && !missingYesterdayEOD) return;
    navigate('/eod-report');
  };
  
  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-gray-900 mb-1">Welcome back, {user?.name || 'Employee'}!</h1>
              <p className="text-sm text-gray-600">Here's your daily overview</p>
            </div>
            <div className="flex items-center gap-3">
              <Button onClick={handleSubmitEOD} disabled={cannotSubmitToday && !missingYesterdayEOD}>
                <FileEdit className="w-4 h-4 mr-2" />
                Submit EOD Report
              </Button>
              <Button variant="ghost" onClick={handleLogout}>
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-6 space-y-6">
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {isLoading && (
          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <p className="text-sm text-gray-600">Loading your workspace...</p>
          </div>
        )}

        {/* Missing EOD Alert */}
        {missingYesterdayEOD && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0" />
              <div className="flex-1">
                <p className="text-sm text-red-800">
                  <strong>Action Required:</strong> You have not submitted yesterday's ({yesterday}) EOD report. Please submit it now.
                </p>
              </div>
              <Button size="sm" variant="destructive" onClick={handleSubmitEOD}>
                Submit Now
              </Button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Today's Tasks */}
          <Card>
            <CardHeader>
              <CardTitle>Today's Tasks</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {myTasks.length > 0 ? (
                  myTasks.map((assignment) => {
                    const project = projects.find(p => p.id === assignment.projectId);
                    const task = tasks.find(t => t.id === assignment.taskId);
                    const hasEOD = todayEOD.some(e => e.taskId === assignment.taskId);

                    return (
                      <div key={assignment.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                        <div className="flex-1">
                          <p className="text-sm text-gray-900 font-semibold">{task?.name}</p>
                          <p className="text-xs text-gray-700 font-semibold">{project?.name}</p>
                          {task?.type === 'Measurable' && (
                            <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1 text-xs text-blue-600">
                              <span>Target Count: {task.targetCount === 'N/A' || task.targetCount === undefined ? 'N/A' : task.targetCount}</span>
                              <span>Target Time: {task.targetTimeCount === 'N/A' || task.targetTimeCount === undefined ? 'N/A' : task.targetTimeCount + ' min'}</span>
                            </div>
                          )}
                          {project?.link && (
                            <a
                              href={project.link}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 mt-2"
                            >
                              Guidelines
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={hasEOD ? 'success' : 'warning'}>
                            {hasEOD ? 'Submitted' : 'Pending'}
                          </Badge>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-8">
                    <CheckCircle className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-sm text-gray-500">No tasks assigned</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Recent Submissions (Past 24 Hours) */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Submissions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {recentEOD.length > 0 ? (
                  recentEOD.map((entry) => {
                    const project = projects.find(p => p.id === entry.projectId);
                    const task = tasks.find(t => t.id === entry.taskId);

                    return (
                      <div key={entry.id} className="flex items-center justify-between p-3 border-b border-gray-100 last:border-0">
                        <div className="flex-1">
                          <p className="text-sm text-gray-900 font-medium">{task?.name}</p>
                          <p className="text-xs text-gray-600">{project?.name}</p>
                          {entry.comment && (
                            <p className="text-xs text-gray-500 mt-1 italic">"{entry.comment}"</p>
                          )}
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-gray-900">Working Time: {entry.timeSpent} hours</p>
                          {entry.count && <p className="text-xs text-blue-600">Task Count: {entry.count}</p>}
                          {entry.timeCount != null && <p className="text-xs text-blue-600">Task Duration: {entry.timeCount} mins</p>}
                          <p className="text-xs text-gray-500">{entry.date}</p>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-8">
                    <FileEdit className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-sm text-gray-500">
                      No submissions in the past 24 hours
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* History Section - Last 7 Days */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-4">
              <CardTitle>History</CardTitle>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Calendar className="w-4 h-4" />
                  Last 7 Days ({sevenDaysAgoStr} to {today})
                </div>
                <Button variant="secondary" size="sm" onClick={() => setShowHistory((current) => !current)}>
                  {showHistory ? 'Hide History' : 'View History'}
                </Button>
              </div>
            </div>
          </CardHeader>
          {showHistory && (
          <CardContent>
            {sortedLast7DaysEOD.length > 0 ? (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Project</TableHead>
                      <TableHead>Task</TableHead>
                      <TableHead>Working Time (hours)</TableHead>
                      <TableHead>Task Count</TableHead>
                      <TableHead>Task Duration (mins)</TableHead>
                      <TableHead>Comment</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedLast7DaysEOD.map((entry) => {
                      const project = projects.find(p => p.id === entry.projectId);
                      const task = tasks.find(t => t.id === entry.taskId);

                      return (
                        <TableRow key={entry.id}>
                          <TableCell>{entry.date}</TableCell>
                          <TableCell>{project?.name}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {task?.name}
                              {task?.type === 'Measurable' && (
                                <Badge variant="info" className="text-xs">M</Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>{entry.timeSpent} hours</TableCell>
                          <TableCell>{entry.count || '-'}</TableCell>
                          <TableCell>{entry.timeCount != null ? entry.timeCount + ' mins' : '-'}</TableCell>
                          <TableCell>
                            <div className="max-w-xs truncate" title={entry.comment}>
                              {entry.comment || '-'}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="success">Submitted</Badge>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-12">
                <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">No EOD entries in the last 7 days</p>
              </div>
            )}
          </CardContent>
          )}
        </Card>
      </div>
    </div>
  );
}
