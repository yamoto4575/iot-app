import { useState, useEffect } from 'react'
import './App.css'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine
} from 'recharts'

const supabaseUrl = 'https://jymgrlhtffakgmcnhrmt.supabase.co/rest/v1/sensor_data'
const supabaseKey = 'sb_publishable_DtZY6IjHBLx9lqSP_If_xw_gEWtTNu_'
const LUX_THRESHOLD = 20

type SensorData = {
  id: number
  created_at: string
  lux: number
}

function App() {
  const [data, setData] = useState<SensorData[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastFetched, setLastFetched] = useState<Date | null>(null)

  async function getData() {
    setIsLoading(true)
    try {
      const response = await fetch(
        supabaseUrl + '?select=*&order=id.desc&limit=10',
        {
          headers: {
            apikey: supabaseKey
          }
        }
      )
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`)
      }
      const json = await response.json()
      if (Array.isArray(json)) {
        setData(json)
        setError(null)
        setLastFetched(new Date())
      }
    } catch (err) {
      setError('データの取得に失敗しました。接続設定を確認してください。')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    getData()
    const timer = setInterval(getData, 5000)
    return () => clearInterval(timer)
  }, [])

  const latest = data[0]
  const isBright = latest ? latest.lux > LUX_THRESHOLD : false

  const luxValues = data.map((d) => d.lux)
  const avgLux =
    luxValues.length > 0
      ? (luxValues.reduce((sum, v) => sum + v, 0) / luxValues.length).toFixed(1)
      : '-'
  const minLux = luxValues.length > 0 ? Math.min(...luxValues) : '-'
  const maxLux = luxValues.length > 0 ? Math.max(...luxValues) : '-'

  const chartData = [...data].reverse().map((item) => ({
    ...item,
    timeLabel: new Date(item.created_at).toLocaleTimeString('ja-JP', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    })
  }))

  return (
    <div className="workspace">
      <header className="topbar">
        <div className="title-group">
          <h1>教室の明るさモニター</h1>
          <div className="live-status">
            <span className={`dot ${error ? 'dot-error' : 'dot-ok'}`} />
            <span>
              {lastFetched
                ? `最終取得: ${lastFetched.toLocaleTimeString('ja-JP')}（5秒ごとに自動更新）`
                : '接続中...'}
            </span>
          </div>
        </div>

        <button className="btn-refresh" onClick={getData} disabled={isLoading}>
          {isLoading ? '更新中...' : '手動更新'}
        </button>
      </header>

      {error && <div className="alert-error">{error}</div>}

      <section className="kpi-grid">
        <div className="kpi-card highlight">
          <div className="kpi-label">現在の照度 / 判定</div>
          <div className="kpi-main">
            <span className="kpi-value">
              {latest ? `${latest.lux}` : '-'}
              <small>Lux</small>
            </span>
            {latest && (
              <span className={`badge ${isBright ? 'badge-bright' : 'badge-dark'}`}>
                {isBright ? 'Bright（基準以上）' : 'Dark（基準以下）'}
              </span>
            )}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">平均照度（直近10件）</div>
          <div className="kpi-value">
            {avgLux}
            <small>Lux</small>
          </div>
          <div className="kpi-sub">しきい値: {LUX_THRESHOLD} Lux</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">最小 / 最大（直近10件）</div>
          <div className="kpi-value">
            {minLux} <span className="slash">/</span> {maxLux}
            <small>Lux</small>
          </div>
          <div className="kpi-sub">計測件数: {data.length} 件</div>
        </div>
      </section>

      <section className="content-grid">
        <div className="panel">
          <div className="panel-header">
            <h2>照度推移グラフ</h2>
            <span className="panel-note">赤点線: しきい値 ({LUX_THRESHOLD} Lux)</span>
          </div>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData} margin={{ top: 12, right: 20, left: -8, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis
                  dataKey="timeLabel"
                  tick={{ fontSize: 12, fill: '#475569' }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: '#475569' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #cbd5e1',
                    borderRadius: '6px',
                    fontSize: '13px'
                  }}
                />
                <ReferenceLine
                  y={LUX_THRESHOLD}
                  stroke="#ef4444"
                  strokeDasharray="4 4"
                  strokeWidth={1.5}
                />
                <Line
                  type="monotone"
                  dataKey="lux"
                  name="照度 (Lux)"
                  stroke="#2563eb"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: '#2563eb' }}
                  activeDot={{ r: 5.5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <h2>計測ログ（最新10件）</h2>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>計測日時</th>
                  <th className="num">照度 (Lux)</th>
                  <th>判定</th>
                </tr>
              </thead>
              <tbody>
                {data.map((item) => {
                  const bright = item.lux > LUX_THRESHOLD
                  return (
                    <tr key={item.id}>
                      <td className="mono muted">#{item.id}</td>
                      <td className="mono">{new Date(item.created_at).toLocaleString('ja-JP')}</td>
                      <td className="mono num strong">{item.lux}</td>
                      <td>
                        <span className={`badge sm ${bright ? 'badge-bright' : 'badge-dark'}`}>
                          {bright ? 'Bright' : 'Dark'}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  )
}

export default App