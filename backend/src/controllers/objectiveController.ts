import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

// Define types for our mock storage
interface MockObjective {
  id: string;
  line: number;
  objective: number;
  cardCode: string | null;
  lot: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface MockModification {
  id: string;
  line: number;
  oldObjective: number;
  newObjective: number;
  oldCardCode: string | null;
  newCardCode: string | null;
  oldLot: string | null;
  newLot: string | null;
  modifiedAt: Date;
  modifiedBy: string;
}

interface MockStorage {
  objectives: MockObjective[];
  modifications: MockModification[];
}

// In-memory storage for mock objectives and modifications
const mockStorage: MockStorage = {
  objectives: [
    { id: 'mock-objective-1', line: 1, objective: 300, cardCode: 'CARD-1', lot: 'LOT-1A', isActive: true, createdAt: new Date(), updatedAt: new Date() },
    { id: 'mock-objective-2', line: 2, objective: 350, cardCode: 'CARD-2', lot: 'LOT-2A', isActive: true, createdAt: new Date(), updatedAt: new Date() },
    { id: 'mock-objective-3', line: 3, objective: 400, cardCode: 'CARD-3', lot: 'LOT-3A', isActive: true, createdAt: new Date(), updatedAt: new Date() },
    { id: 'mock-objective-4', line: 4, objective: 450, cardCode: 'CARD-4', lot: 'LOT-4A', isActive: true, createdAt: new Date(), updatedAt: new Date() },
    { id: 'mock-objective-5', line: 5, objective: 500, cardCode: 'CARD-5', lot: 'LOT-5A', isActive: true, createdAt: new Date(), updatedAt: new Date() },
    { id: 'mock-objective-6', line: 6, objective: 550, cardCode: 'CARD-6', lot: 'LOT-6A', isActive: true, createdAt: new Date(), updatedAt: new Date() }
  ],
  modifications: []
};

const prisma = new PrismaClient();

// Get all line objectives
export const getAllObjectives = async (req: Request, res: Response) => {
  try {
    const objectives = await prisma.lineObjective.findMany({
      orderBy: [
        { line: 'asc' },
        { createdAt: 'desc' }
      ]
    });

    res.json({
      success: true,
      data: objectives
    });
  } catch (error) {
    console.error('Error fetching objectives:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch objectives'
    });
  }
};

// Get active objectives for all lines
export const getActiveObjectives = async (req: Request, res: Response) => {
  try {
    // Return the current active objectives from our mock storage
    res.json({
      success: true,
      data: mockStorage.objectives
    });
  } catch (error) {
    console.error('Error fetching mock objectives:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch mock objectives'
    });
  }
};

// Get current line objectives (simplified)
export const getCurrentLineObjectives = async (req: Request, res: Response) => {
  try {
    // Return simplified version of the objectives
    const simplifiedObjectives = mockStorage.objectives.map(obj => ({
      line: obj.line,
      objective: obj.objective,
      cardCode: obj.cardCode,
      lot: obj.lot,
      isActive: obj.isActive,
      createdAt: obj.createdAt
    }));
    
    res.json({
      success: true,
      data: simplifiedObjectives
    });
  } catch (error) {
    console.error('Error fetching mock line objectives:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch mock line objectives'
    });
  }
};

// Create or update a line objective
export const createLineObjective = async (req: Request, res: Response) => {
  try {
    const { line, objective, cardCode, lot } = req.body;

    console.log('Request body:', { line, objective, cardCode, lot });

    // Validate required fields
    if (!line || !objective) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: line, objective'
      });
    }

    // Validate line number (1-6)
    if (line < 1 || line > 6) {
      return res.status(400).json({
        success: false,
        error: 'Line number must be between 1 and 6'
      });
    }

    // Validate objective value
    if (objective <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Objective must be greater than 0'
      });
    }

    // Parse values to ensure correct types
    const lineNumber = parseInt(line.toString());
    const objectiveValue = parseInt(objective.toString());
    const cardCodeValue = cardCode || null;
    const lotValue = lot || null;

    // Find the current objective for this line
    const currentObjectiveIndex = mockStorage.objectives.findIndex(obj => obj.line === lineNumber);
    const currentObjective = currentObjectiveIndex >= 0 ? mockStorage.objectives[currentObjectiveIndex] : null;

    // Create a new objective
    const newObjective = {
      id: `mock-objective-${Date.now()}`,
      line: lineNumber,
      objective: objectiveValue,
      cardCode: cardCodeValue,
      lot: lotValue,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    // Record the modification if there was a previous objective and it's different
    if (currentObjective) {
      // Only create a modification if something actually changed
      if (currentObjective.objective !== objectiveValue || 
          currentObjective.cardCode !== cardCodeValue || 
          currentObjective.lot !== lotValue) {
        
        // Create a modification record
        const modification = {
          id: `mock-mod-${Date.now()}`,
          line: lineNumber,
          oldObjective: currentObjective.objective,
          newObjective: objectiveValue,
          oldCardCode: currentObjective.cardCode,
          newCardCode: cardCodeValue,
          oldLot: currentObjective.lot,
          newLot: lotValue,
          modifiedAt: new Date(),
          modifiedBy: 'System'
        };
        
        // Add to modifications history
        mockStorage.modifications.unshift(modification);
        
        // Update the objective in storage
        mockStorage.objectives[currentObjectiveIndex] = newObjective;
      }
    } else {
      // Add new objective if none exists
      mockStorage.objectives.push(newObjective);
    }

    res.status(201).json({
      success: true,
      data: newObjective
    });
  } catch (error) {
    console.error('Error creating/updating objective:', error);
    console.error('Error details:', {
      message: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    });
    res.status(500).json({
      success: false,
      error: 'Failed to create/update objective',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
};

// Update an existing objective
export const updateObjective = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { line, objective, cardCode, lot } = req.body;

    // Validate required fields
    if (!line || !objective) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: line, objective'
      });
    }

    // Validate line number (1-6)
    if (line < 1 || line > 6) {
      return res.status(400).json({
        success: false,
        error: 'Line number must be between 1 and 6'
      });
    }

    // Validate objective value
    if (objective <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Objective must be greater than 0'
      });
    }

    // Create mock updated objective
    const mockUpdatedObjective = {
      id: id || `mock-objective-${Date.now()}`,
      line: parseInt(line.toString()),
      objective: parseInt(objective.toString()),
      cardCode: cardCode || null,
      lot: lot || null,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    res.json({
      success: true,
      data: mockUpdatedObjective
    });
  } catch (error) {
    console.error('Error updating mock objective:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update mock objective'
    });
  }
};

// Delete an objective
export const deleteObjective = async (req: Request, res: Response) => {
  try {
    // No need to actually delete anything, just return success
    res.json({
      success: true,
      message: 'Objective deleted successfully'
    });
  } catch (error) {
    console.error('Error in mock delete objective:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete mock objective'
    });
  }
};

// Get all objective modifications
export const getAllObjectiveModifications = async (req: Request, res: Response) => {
  try {
    // Return all modifications from our mock storage
    res.json({
      success: true,
      data: mockStorage.modifications
    });
  } catch (error) {
    console.error('Error fetching objective modifications:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch objective modifications'
    });
  }
};

// Get modifications for a specific line
export const getObjectiveModifications = async (req: Request, res: Response) => {
  try {
    const { line } = req.params;
    const lineNumber = parseInt(line || '1');

    // Filter modifications for the specific line
    const lineModifications = mockStorage.modifications.filter(mod => mod.line === lineNumber);

    res.json({
      success: true,
      data: lineModifications
    });
  } catch (error) {
    console.error('Error fetching modifications for line:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch modifications for line'
    });
  }
};
