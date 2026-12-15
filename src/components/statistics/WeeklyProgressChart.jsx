import React, { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useDaymark } from '../../context/DaymarkContext';
import { getWeeklyProgressData } from '../../utils/calculations';
import { formatDisplayDate, shiftWeekKey } from '../../utils/dateUtils';
import './Statistics.css';

const PASTEL_DAY_BARS = [
  '#C4ADE3', // Mon - Lavender
  '#A8CCE2', // Tue - Sky blue
  '#EEBE9F', // Wed - Peach
  '#E3A6B5', // Thu - Cherry pink
  '#ECD792', // Fri - Butter yellow
  '#CCB4E8', // Sat - Soft lilac
  '#B6D3CF', // Sun - Soft mist sage
];

function CustomWeekTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0].payload;

  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-date">{formatDisplayDate(item.dateKey, 'EEE, MMM d, yyyy')}</div>
      {item.isFuture ? (
        <div className="chart-tooltip-muted">Upcoming day</div>
      ) : !item.hasData ? (
        <div className="chart-tooltip-muted">No habits or tasks scheduled</div>
      ) : (
        <>
          <div className="chart-tooltip-pct">{item.percentage}% completed</div>
          <div className="chart-tooltip-detail">
            {item.totalCompleted} of {item.totalApplicable} items completed
          </div>
          <div className="chart-tooltip-breakdown">
            Habits {item.completedHabitsCount}/{item.scheduledHabitsCount} · Tasks{' '}
            {item.completedTasksCount}/{item.tasksCount}
          </div>
        </>
      )}
    </div>
  );
}

export function WeeklyProgressChart({
  compact = false,
  selectedDateKey = null,
  onSelectDate = null,
  headerAction = null,
}) {
  const { habits, habitSnapshots, habitCompletions, tasks, journalEntries, todayKey } = useDaymark();
  const [weekRefKey, setWeekRefKey] = useState(todayKey);

  const weekData = useMemo(
    () =>
      getWeeklyProgressData(
        weekRefKey,
        { habits, habitSnapshots, habitCompletions, tasks, journalEntries },
        todayKey
      ),
    [weekRefKey, habits, habitSnapshots, habitCompletions, tasks, journalEntries, todayKey]
  );

  const hasAnyWeekActivity = weekData.some((d) => d.hasData);
  const highlightedKey = selectedDateKey || todayKey;

  const weekStartLabel = formatDisplayDate(weekData[0].dateKey, 'MMM d');
  const weekEndLabel = formatDisplayDate(weekData[6].dateKey, 'MMM d, yyyy');

  return (
    <section className="dm-card stats-chart-card" aria-label="Weekly progress chart">
      <div className="stats-card-header">
        <div>
          <h2 className="stats-card-title">Weekly Progress</h2>
          <p className="stats-card-subtitle">
            {weekStartLabel} – {weekEndLabel}
          </p>
        </div>

        <div className="stats-header-controls">
          {weekRefKey !== todayKey && !compact && (
            <button
              type="button"
              className="dm-btn dm-btn-ghost dm-btn-sm"
              onClick={() => setWeekRefKey(todayKey)}
            >
              This week
            </button>
          )}
          <div className="week-nav-group">
            <button
              type="button"
              className="dm-icon-btn"
              onClick={() => setWeekRefKey((k) => shiftWeekKey(k, -1))}
              aria-label="Previous week"
              title="Previous week"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              className="dm-icon-btn"
              onClick={() => setWeekRefKey((k) => shiftWeekKey(k, 1))}
              aria-label="Next week"
              title="Next week"
            >
              <ChevronRight size={16} />
            </button>
          </div>
          {headerAction}
        </div>
      </div>

      {!hasAnyWeekActivity ? (
        <div className={`chart-empty-state ${compact ? 'compact' : ''}`}>
          <p>No scheduled habits or tasks recorded for this week.</p>
        </div>
      ) : (
        <div className={`chart-container ${compact ? 'compact' : ''}`}>
          <ResponsiveContainer width="100%" height={compact ? 195 : 255}>
            <BarChart
              data={weekData}
              margin={{ top: 10, right: 8, left: -20, bottom: 2 }}
              barCategoryGap="26%"
            >
              <CartesianGrid
                stroke="#E4DBE9"
                strokeDasharray="3 4"
                vertical={false}
                opacity={0.85}
              />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#786B7C', fontSize: 12 }}
                dy={6}
              />
              <YAxis
                domain={[0, 100]}
                ticks={[0, 25, 50, 75, 100]}
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#786B7C', fontSize: 11 }}
                tickFormatter={(v) => `${v}%`}
              />
              <Tooltip
                cursor={{ fill: 'rgba(205, 184, 232, 0.16)' }}
                content={<CustomWeekTooltip />}
              />
              <Bar
                dataKey="percentage"
                radius={[7, 7, 3, 3]}
                maxBarSize={38}
                onClick={(barData) => {
                  const clickedKey = barData?.payload?.dateKey || barData?.dateKey;
                  if (onSelectDate && clickedKey) {
                    onSelectDate(clickedKey);
                  }
                }}
                style={{ cursor: onSelectDate ? 'pointer' : 'default' }}
              >
                {weekData.map((entry, idx) => {
                  const isHighlighted = entry.dateKey === highlightedKey;
                  let fill = PASTEL_DAY_BARS[idx % PASTEL_DAY_BARS.length];
                  if (entry.isFuture || !entry.hasData) {
                    fill = '#EAE2ED';
                  } else if (isHighlighted) {
                    fill = '#89B888';
                  }
                  return <Cell key={entry.dateKey} fill={fill} />;
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
