import { useState, useEffect } from "react";
import { Line } from "react-chartjs-2";
import { AlertTriangle } from "lucide-react";
// import { factoryAPI } from "../../services/api"; // Will use in real implementation
import { useRefresh } from "../../context/RefreshContext";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface TrendData {
  date: string;
  production: number;
  defects: number;
  defectRate: number;
}

export default function ProductionQualityTrendChart() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [trendData, setTrendData] = useState<TrendData[]>([]);
  const { refreshTrigger } = useRefresh();

  useEffect(() => {
    fetchTrendData();
  }, [refreshTrigger]);

  const fetchTrendData = async () => {
    try {
      setLoading(true);
      setError("");

      // In a real app, we would fetch from API
      // For now, generate mock data for the last 14 days
      const mockData: TrendData[] = [];
      const today = new Date();
      
      for (let i = 13; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        
        // Generate realistic production numbers (higher on weekdays, lower on weekends)
        const isWeekend = [0, 6].includes(date.getDay()); // 0 = Sunday, 6 = Saturday
        const baseProduction = isWeekend ? 150 : 300;
        const randomFactor = Math.random() * 0.3 + 0.85; // 0.85 to 1.15
        
        const production = Math.round(baseProduction * randomFactor);
        
        // Defect rate varies between 1.5% and 4%
        const defectRate = (Math.random() * 2.5 + 1.5) / 100;
        const defects = Math.round(production * defectRate);
        
        mockData.push({
          date: date.toISOString().split('T')[0],
          production,
          defects,
          defectRate: parseFloat((defectRate * 100).toFixed(2))
        });
      }
      
      setTrendData(mockData);
    } catch (error) {
      console.error("Error fetching trend data:", error);
      setError("Erreur lors du chargement des données de tendance");
    } finally {
      setLoading(false);
    }
  };

  // Format dates for display (DD/MM)
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return `${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1).toString().padStart(2, '0')}`;
  };

  const chartData = {
    labels: trendData.map(item => formatDate(item.date)),
    datasets: [
      {
        label: 'Production',
        data: trendData.map(item => item.production),
        borderColor: 'rgb(59, 130, 246)', // blue-500
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        borderWidth: 2,
        fill: true,
        tension: 0.4,
        yAxisID: 'y'
      },
      {
        label: 'Défauts',
        data: trendData.map(item => item.defects),
        borderColor: 'rgb(239, 68, 68)', // red-500
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
        borderWidth: 2,
        fill: true,
        tension: 0.4,
        yAxisID: 'y'
      },
      {
        label: 'Taux de Défaut (%)',
        data: trendData.map(item => item.defectRate),
        borderColor: 'rgb(245, 158, 11)', // amber-500
        backgroundColor: 'rgba(245, 158, 11, 0.5)',
        borderWidth: 2,
        borderDash: [5, 5],
        fill: false,
        tension: 0.4,
        yAxisID: 'y1'
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top' as const,
        labels: {
          boxWidth: 12,
          usePointStyle: true,
          pointStyle: 'circle'
        }
      },
      tooltip: {
        mode: 'index' as const,
        intersect: false,
        callbacks: {
          label: function(context: any) {
            let label = context.dataset.label || '';
            if (label) {
              label += ': ';
            }
            if (context.dataset.label === 'Taux de Défaut (%)') {
              label += context.parsed.y + '%';
            } else {
              label += context.parsed.y;
            }
            return label;
          }
        }
      }
    },
    scales: {
      x: {
        grid: {
          display: false
        }
      },
      y: {
        type: 'linear' as const,
        display: true,
        position: 'left' as const,
        title: {
          display: true,
          text: 'Quantité'
        },
        grid: {
          color: 'rgba(0, 0, 0, 0.05)'
        }
      },
      y1: {
        type: 'linear' as const,
        display: true,
        position: 'right' as const,
        title: {
          display: true,
          text: 'Taux de Défaut (%)'
        },
        min: 0,
        max: 5,
        grid: {
          drawOnChartArea: false
        }
      }
    }
  };

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 dark:border-red-800 dark:bg-red-900/20">
        <div className="flex items-center">
          <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 mr-2" />
          <span className="text-red-800 dark:text-red-200">{error}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
      <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90 mb-4">
        Tendance de Production et Qualité (14 jours)
      </h3>
      
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : (
        <div className="h-80">
          <Line data={chartData} options={chartOptions} />
        </div>
      )}
    </div>
  );
}
