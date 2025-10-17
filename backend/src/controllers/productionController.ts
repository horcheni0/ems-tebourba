import { Request, Response } from 'express';
import prisma from '../config/database';

// Get all production entries with filtering
export const getProductionEntries = async (req: Request, res: Response) => {
  try {
    const {
      userId,
      line,
      cardCode,
      startDate,
      endDate,
      page = '1',
      limit = '50'
    } = req.query;

    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    // Build where clause for prisma query
    const where: any = {};
    
    if (userId) {
      where.userId = userId as string;
    }
    
    if (line) {
      where.line = parseInt(line as string);
    }
    
    if (cardCode) {
      where.cardCode = {
        contains: cardCode as string,
        mode: 'insensitive'
      };
    }
    
    if (startDate) {
      where.createdAt = {
        ...where.createdAt,
        gte: new Date(startDate as string)
      };
    }
    
    if (endDate) {
      const endDateObj = new Date(endDate as string);
      endDateObj.setHours(23, 59, 59, 999); // End of day
      where.createdAt = {
        ...where.createdAt,
        lte: endDateObj
      };
    }
    
    // Get total count for pagination
    const total = await prisma.productionEntry.count({ where });
    
    // Get entries with pagination but WITHOUT including user data first
    try {
      // First get all entries without including user to avoid the null reference error
      const entries = await prisma.productionEntry.findMany({
        where,
        orderBy: {
          createdAt: 'desc'
        },
        skip,
        take: limitNum
      });
      
      // Then for each entry, try to get its user data safely
      const processedEntries = await Promise.all(entries.map(async (entry) => {
        try {
          // Try to get the user for this entry
          const user = await prisma.user.findUnique({
            where: { id: entry.userId }
          });
          
          // If user exists, return entry with user data
          if (user) {
            return {
              ...entry,
              user: user
            };
          } else {
            // If user doesn't exist, return entry with placeholder user
            return {
              ...entry,
              user: {
                id: "unknown",
                nom: "Unknown",
                prenom: "User",
                role: "CONDUCTEUR_MACHINE",
                note: 0,
                createdAt: new Date(),
                updatedAt: new Date()
              }
            };
          }
        } catch (error) {
          // If there's an error getting user, return entry with placeholder user
          return {
            ...entry,
            user: {
              id: "unknown",
              nom: "Unknown",
              prenom: "User",
              role: "CONDUCTEUR_MACHINE",
              note: 0,
              createdAt: new Date(),
              updatedAt: new Date()
            }
          };
        }
      }));
    
      res.json({
        success: true,
        data: processedEntries,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          pages: Math.ceil(total / limitNum)
        }
      });
    } catch (error) {
      console.error('Error processing production entries:', error);
      // Fallback to empty result
      res.json({
        success: true,
        data: [],
        pagination: {
          page: pageNum,
          limit: limitNum,
          total: 0,
          pages: 0
        }
      });
    }
  } catch (error) {
    console.error('Error fetching production entries:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch production entries'
    });
  }
};

// Get production entry by ID
export const getProductionEntryById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        error: 'Invalid entry ID'
      });
    }

    // Find the entry in database without including user
    const entry = await prisma.productionEntry.findUnique({
      where: { id }
    });

    if (!entry) {
      return res.status(404).json({
        success: false,
        error: 'Production entry not found'
      });
    }

    // Safely get user data
    let userData;
    try {
      userData = await prisma.user.findUnique({
        where: { id: entry.userId }
      });
    } catch (error) {
      console.error('Error fetching user data:', error);
      userData = null;
    }

    // Create processed entry with user data or placeholder
    const processedEntry = {
      ...entry,
      user: userData || {
        id: "unknown",
        nom: "Unknown",
        prenom: "User",
        role: "CONDUCTEUR_MACHINE",
        note: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    };

    return res.json({
      success: true,
      data: processedEntry
    });
  } catch (error) {
    console.error('Error fetching production entry:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch production entry'
    });
  }
};

// Create new production entry
export const createProductionEntry = async (req: Request, res: Response) => {
  try {
    const {
      userId,
      line,
      cardCode,
      quantity,
      timeSpent,
      failedCards,
      problemDetails,
      lot
    } = req.body;

    // Validation
    if (!userId || !line || !cardCode || !quantity || !timeSpent || failedCards === undefined) {
      return res.status(400).json({
        success: false,
        error: 'userId, line, cardCode, quantity, timeSpent, and failedCards are required'
      });
    }

    const lineNum = parseInt(String(line));
    if (lineNum < 1 || lineNum > 6) {
      return res.status(400).json({
        success: false,
        error: 'Line must be between 1 and 6'
      });
    }

    const quantityNum = parseInt(String(quantity));
    if (quantityNum <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Quantity must be greater than 0'
      });
    }

    const timeSpentNum = parseFloat(String(timeSpent));
    if (timeSpentNum <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Time spent must be greater than 0'
      });
    }

    const failedCardsNum = parseInt(String(failedCards));
    if (failedCardsNum < 0) {
      return res.status(400).json({
        success: false,
        error: 'Failed cards cannot be negative'
      });
    }

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Create a new entry in the database
    const newEntry = await prisma.productionEntry.create({
      data: {
        userId,
        line: lineNum,
        cardCode,
        lot,
        quantity: quantityNum,
        timeSpent: timeSpentNum,
        failedCards: failedCardsNum,
        problemDetails
      },
      include: {
        user: true
      }
    });

    return res.status(201).json({
      success: true,
      data: newEntry,
      message: 'Production entry created successfully'
    });
  } catch (error) {
    console.error('Error creating production entry:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to create production entry'
    });
  }
};

// Update production entry
export const updateProductionEntry = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      userId,
      line,
      cardCode,
      quantity,
      timeSpent,
      failedCards,
      problemDetails,
      lot
    } = req.body;

    if (!id) {
      return res.status(400).json({
        success: false,
        error: 'Invalid entry ID'
      });
    }

    // Check if entry exists
    const existingEntry = await prisma.productionEntry.findUnique({
      where: { id }
    });

    if (!existingEntry) {
      return res.status(404).json({
        success: false,
        error: 'Production entry not found'
      });
    }

    // Validation
    if (line && (parseInt(String(line)) < 1 || parseInt(String(line)) > 6)) {
      return res.status(400).json({
        success: false,
        error: 'Line must be between 1 and 6'
      });
    }

    if (quantity && parseInt(String(quantity)) <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Quantity must be greater than 0'
      });
    }

    if (timeSpent && parseFloat(String(timeSpent)) <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Time spent must be greater than 0'
      });
    }

    if (failedCards !== undefined && parseInt(String(failedCards)) < 0) {
      return res.status(400).json({
        success: false,
        error: 'Failed cards cannot be negative'
      });
    }
    
    // If userId is changing, check if new user exists
    if (userId && userId !== existingEntry.userId) {
      const userExists = await prisma.user.findUnique({
        where: { id: userId }
      });
      
      if (!userExists) {
        return res.status(404).json({
          success: false,
          error: 'User not found'
        });
      }
    }

    // Update the entry in database
    const updatedEntry = await prisma.productionEntry.update({
      where: { id },
      data: {
        userId: userId || undefined,
        line: line ? parseInt(String(line)) : undefined,
        cardCode: cardCode || undefined,
        lot: lot !== undefined ? lot : undefined,
        quantity: quantity ? parseInt(String(quantity)) : undefined,
        timeSpent: timeSpent ? parseFloat(String(timeSpent)) : undefined,
        failedCards: failedCards !== undefined ? parseInt(String(failedCards)) : undefined,
        problemDetails: problemDetails !== undefined ? problemDetails : undefined
      },
      include: {
        user: true
      }
    });

    return res.json({
      success: true,
      data: updatedEntry,
      message: 'Production entry updated successfully'
    });
  } catch (error) {
    console.error('Error updating production entry:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to update production entry'
    });
  }
};

// Delete production entry
export const deleteProductionEntry = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        error: 'Invalid entry ID'
      });
    }

    // Check if entry exists
    const existingEntry = await prisma.productionEntry.findUnique({
      where: { id }
    });

    if (!existingEntry) {
      return res.status(404).json({
        success: false,
        error: 'Production entry not found'
      });
    }

    // Delete from database
    await prisma.productionEntry.delete({
      where: { id }
    });

    return res.json({
      success: true,
      message: 'Production entry deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting production entry:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to delete production entry'
    });
  }
};
