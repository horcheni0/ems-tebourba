import { useState, useEffect } from "react";
import { Bar } from "react-chartjs-2";
import { AlertTriangle } from "lucide-react";
// import { factoryAPI } from "../../services/api"; // Will use in real implementation
import { useRefresh } from "../../context/RefreshContext";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

interface LineData {
  line: number;
  production: number;
  defects: number;
  objective: number;
}

export default function ProductionByLineChart() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lineData, setLineData] = useState<LineData[]>([]);
  const { refreshTrigger } = useRefresh();

  useEffect(() => {
    fetchLineData();
  }, [refreshTrigger]);

  const fetchLineData = async () => {
    try {
      setLoading(true);
      setError("");

      // In a real app, we would fetch from API
      // For now, generate mock data for all 6 lines
      const mockData: LineData[] = [];
      
      for (let line = 1; line <= 6; line++) {
        // Generate realistic production numbers with different patterns for each line
        let production: number;
        let defects: number;
        let objective: number;
        
        switch (line) {
          case 1:
            // Line 1: High production, low defect rate
            production = 320 + Math.floor(Math.random() * 40);
            defects = Math.floor(production * 0.015);
            objective = 350;
            break;
          case 2:
            // Line 2: Medium-high production, medium defect rate
            production = 280 + Math.floor(Math.random() * 30);
            defects = Math.floor(production * 0.025);
            objective = 300;
            break;
          case 3:
            // Line 3: Medium production, medium defect rate
            production = 250 + Math.floor(Math.random() * 30);
            defects = Math.floor(production * 0.02);
            objective = 280;
            break;
          case 4:
            // Line 4: Medium-low production, high defect rate
            production = 220 + Math.floor(Math.random() * 25);
            defects = Math.floor(production * 0.035);
            objective = 250;
            break;
          case 5:
            // Line 5: Low production, medium-high defect rate
            production = 190 + Math.floor(Math.random() * 20);
            defects = Math.floor(production * 0.03);
            objective = 220;
            break;
          case 6:
            // Line 6: Very low production, very high defect rate
            production = 150 + Math.floor(Math.random() * 20);
            defects = Math.floor(production * 0.04);
            objective = 180;
            break;
          default:
            production = 200;
            defects = 5;
            objective = 250;
        }
        
        mockData.push({
          line,
          production,
          defects,
          objective
        });
      }
      
      setLineData(mockData);
    } catch (error) {
      console.error("Error fetching line data:", error);
      setError("Erreur lors du chargement des données par ligne");
    } finally {
      setLoading(false);
    }
  };

  // Use type assertion to handle mixed chart types
  const chartData = {
    labels: lineData.map(item => `Ligne ${item.line}`),
    datasets: [
      {
        label: 'Production',
        data: lineData.map(item => item.production),
        backgroundColor: 'rgba(59, 130, 246, 0.7)', // blue-500
        borderColor: 'rgb(59, 130, 246)',
        borderWidth: 1
      },
      {
        label: 'Défauts',
        data: lineData.map(item => item.defects),
        backgroundColor: 'rgba(239, 68, 68, 0.7)', // red-500
        borderColor: 'rgb(239, 68, 68)',
        borderWidth: 1
      },
      {
        label: 'Objectif',
        data: lineData.map(item => item.objective),
        type: 'line' as const,
        backgroundColor: 'rgba(16, 185, 129, 0.2)', // green-500
        borderColor: 'rgb(16, 185, 129)',
        borderWidth: 2,
        borderDash: [5, 5],
        pointStyle: 'rectRot',
        pointRadius: 5,
        pointBorderColor: 'rgb(16, 185, 129)',
        pointBackgroundColor: 'rgb(16, 185, 129)'
      }
    ]
  } as any; // Type assertion to avoid TypeScript errors with mixed chart types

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
        intersect: false
      }
    },
    scales: {
      x: {
        grid: {
          display: false
        }
      },
      y: {
        beginAtZero: true,
        grid: {
          color: 'rgba(0, 0, 0, 0.05)'
        },
        title: {
          display: true,
          text: 'Quantité'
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
        Production par Ligne vs Objectifs
      </h3>
      
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : (
        <div className="h-80">
          <Bar data={chartData} options={chartOptions} />
        </div>
      )}
    </div>
  );
}
