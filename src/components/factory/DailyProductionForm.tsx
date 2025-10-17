import { useState, useEffect } from "react";
import Button from "../ui/button/Button";
import InputField from "../form/input/InputField";
import Select from "../form/Select";
import TextArea from "../form/input/TextArea";
import { Save, Check, X } from "lucide-react";
import { factoryAPI } from "../../services/api";
import { useRefresh } from "../../context/RefreshContext";

interface User {
  id: string;
  nom: string;
  prenom: string;
  role: "CONDUCTEUR_MACHINE" | "AVANT_FOUR" | "AOI";
}

interface FormData {
  userId: string;
  line: string;
  role: string;
  cardCode: string;
  lot: string;
  quantity: number;
  timeSpent: number;
  failedCards: number;
  problemDetails: string;
}

const lineOptions = [
  { value: "1", label: "Ligne 1" },
  { value: "2", label: "Ligne 2" },
  { value: "3", label: "Ligne 3" },
  { value: "4", label: "Ligne 4" },
  { value: "5", label: "Ligne 5" },
  { value: "6", label: "Ligne 6" }
];

const roleOptions = [
  { value: "CONDUCTEUR_MACHINE", label: "Conducteur Machine" },
  { value: "AVANT_FOUR", label: "Avant Four" },
  { value: "AOI", label: "AOI" }
];

export default function DailyProductionForm() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const { triggerRefresh } = useRefresh();

  const [formData, setFormData] = useState<FormData>({
    userId: "",
    line: "",
    role: "",
    cardCode: "",
    lot: "",
    quantity: 0,
    timeSpent: 0,
    failedCards: 0,
    problemDetails: ""
  });

  // Fetch users on component mount
  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await factoryAPI.getUsers();
      if (response.success) {
        setUsers(response.data);
      } else {
        setErrorMessage("Erreur lors du chargement des utilisateurs");
      }
    } catch (error) {
      console.error("Error fetching users:", error);
      setErrorMessage("Erreur de connexion au serveur");
    }
  };

  // Filter users based on selected role
  const getFilteredUsers = () => {
    let filtered = [...users]; // Create a copy of the users array

    // Filter by role if selected
    if (formData.role) {
      filtered = filtered.filter(user => user.role === formData.role);
    }

    return filtered;
  };

  const handleInputChange = (field: keyof FormData, value: any) => {
    setFormData(prev => {
      const newData = { ...prev };

      if (field === "userId") {
        newData.userId = value;
        // Auto-fill line and role when user is selected
        if (value) {
          const selectedUser = users.find(user => user.id === value);
          if (selectedUser) {
            newData.role = selectedUser.role;
          }
        }
      } else if (field === "line") {
        newData.line = value;
        // Don't clear user when line changes
      } else if (field === "role") {
        newData.role = value;
        // Only clear user if the selected user doesn't have this role
        if (newData.userId) {
          const selectedUser = users.find(user => user.id === newData.userId);
          if (selectedUser && selectedUser.role !== value) {
            newData.userId = "";
          }
        }
      } else {
        (newData as any)[field] = value;
      }

      return newData;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitProduction();
  };

  const submitProduction = async () => {
    setLoading(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const productionData = {
        ...formData,
        userId: formData.userId, // Keep as string for MongoDB
        line: parseInt(formData.line)
      };

      const response = await factoryAPI.createProductionEntry(productionData);
      
      if (response.success) {
        setSuccessMessage("Production enregistrée avec succès!");
        // Trigger refresh for other components
        triggerRefresh();
        // Reset form
        setFormData({
          userId: "",
          line: "",
          role: "",
          cardCode: "",
          lot: "",
          quantity: 0,
          timeSpent: 0,
          failedCards: 0,
          problemDetails: ""
        });
      } else {
        setErrorMessage(response.error || "Une erreur s'est produite");
      }
    } catch (error) {
      console.error("Error saving production:", error);
      setErrorMessage("Erreur de connexion au serveur");
    } finally {
      setLoading(false);
    }
  };

  const filteredUsers = getFilteredUsers();
  const userOptions = filteredUsers.map(user => ({
    value: user.id,
    label: `${user.prenom} ${user.nom} (${user.role})`
  }));

  // Always return all line options
  const getLineOptions = () => {
    return lineOptions;
  };

  // Filter role options based on selected user
  const getRoleOptions = () => {
    if (formData.userId) {
      const selectedUser = users.find(user => user.id === formData.userId);
      if (selectedUser) {
        return roleOptions.filter(option => option.value === selectedUser.role);
      }
    }
    return roleOptions;
  };

  const lineOptionsToShow = getLineOptions();
  const roleOptionsToShow = getRoleOptions();

  return (
    <div className="space-y-6">
      {/* Success Message */}
      {successMessage && (
        <div className="rounded-lg bg-green-50 border border-green-200 p-4 dark:bg-green-900/20 dark:border-green-800">
          <div className="flex items-center">
            <Check className="w-5 h-5 text-green-600 dark:text-green-400 mr-2" />
            <span className="text-green-800 dark:text-green-200">{successMessage}</span>
          </div>
        </div>
      )}

      {/* Error Message */}
      {errorMessage && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-4 dark:bg-red-900/20 dark:border-red-800">
          <div className="flex items-center">
            <X className="w-5 h-5 text-red-600 dark:text-red-400 mr-2" />
            <span className="text-red-800 dark:text-red-200">{errorMessage}</span>
          </div>
        </div>
      )}

      {/* Form */}
      <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
            📊 Enregistrement de Production Quotidienne
          </h3>
          <p className="text-gray-500 dark:text-gray-400">
            Enregistrez les données de production pour le contrôle qualité
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* User Selection Section */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Utilisateur
              </label>
              <Select
                value={formData.userId}
                onChange={(value) => handleInputChange("userId", value)}
                options={userOptions}
                placeholder="Sélectionnez un utilisateur"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Ligne de Production
              </label>
              <Select
                value={formData.line}
                onChange={(value) => handleInputChange("line", value)}
                options={lineOptionsToShow}
                placeholder="Sélectionnez une ligne"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Rôle/Composant
              </label>
              <Select
                value={formData.role}
                onChange={(value) => handleInputChange("role", value)}
                options={roleOptionsToShow}
                placeholder="Sélectionnez un rôle"
              />
            </div>
          </div>

          {/* Production Details Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Modèle de Carte
              </label>
              <InputField
                type="text"
                value={formData.cardCode}
                onChange={(e) => handleInputChange("cardCode", e.target.value)}
                placeholder="Ex: CARD-001, PCB-2024"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Référence du Lot
              </label>
              <InputField
                type="text"
                value={formData.lot}
                onChange={(e) => handleInputChange("lot", e.target.value)}
                placeholder="Ex: LOT-2024-001"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Quantité Produite
              </label>
              <InputField
                type="number"
                value={formData.quantity}
                onChange={(e) => handleInputChange("quantity", parseInt(e.target.value) || 0)}
                min="0"
                placeholder="Nombre de cartes produites"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Temps Passé (heures)
              </label>
              <InputField
                type="number"
                value={formData.timeSpent}
                onChange={(e) => handleInputChange("timeSpent", parseFloat(e.target.value) || 0)}
                min="0"
                step={0.5}
                placeholder="Temps de production en heures"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Cartes Défectueuses
              </label>
              <InputField
                type="number"
                value={formData.failedCards}
                onChange={(e) => handleInputChange("failedCards", parseInt(e.target.value) || 0)}
                min="0"
                placeholder="Nombre de cartes défectueuses"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Détails des Problèmes
            </label>
            <TextArea
              value={formData.problemDetails}
              onChange={(value) => handleInputChange("problemDetails", value)}
              placeholder="Décrivez les problèmes rencontrés, les défauts observés..."
              rows={4}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              disabled={loading}
              className="flex items-center gap-2"
              onClick={submitProduction}
            >
              {loading ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              ) : (
                <Save className="w-4 h-4" />
              )}
              Enregistrer la Production
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
