alter table public.tasks
add column if not exists complexity text check (complexity is null or complexity in ('Low', 'Medium', 'High'));

alter table public.task_assignments
add column if not exists task_type public.task_type,
add column if not exists task_complexity text check (task_complexity is null or task_complexity in ('Low', 'Medium', 'High')),
add column if not exists task_weightage integer check (task_weightage is null or (task_weightage >= 0 and task_weightage <= 100)),
add column if not exists target_count integer check (target_count is null or target_count >= 0),
add column if not exists target_time_count numeric(10, 2) check (target_time_count is null or target_time_count >= 0);

update public.tasks
set
  complexity = case
    when type = 'Non-Measurable' and coalesce(weightage, 0) >= 95 then 'High'
    when type = 'Non-Measurable' and coalesce(weightage, 0) <= 85 then 'Low'
    when type = 'Non-Measurable' then 'Medium'
    else null
  end,
  weightage = case
    when type = 'Non-Measurable' and coalesce(weightage, 0) = 0 then 90
    else weightage
  end
where complexity is null;

update public.task_assignments assignment
set
  task_type = task.type,
  task_complexity = task.complexity,
  task_weightage = task.weightage,
  target_count = task.target_count,
  target_time_count = task.target_time_count
from public.tasks task
where assignment.task_id = task.id
  and (
    assignment.task_type is null
    or assignment.task_weightage is null
    or assignment.target_count is null
    or assignment.target_time_count is null
  );
