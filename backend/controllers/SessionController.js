import sessionModel from "../Models/sessionModel";

// To be seen
export async function getUserSessions(req, res) {
  try {
    // Get logged-in user's ID from authMiddleware
    const userId = req.user._id || req.user.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User not authenticated",
      });
    }

    // Fetch all sessions belonging to this user
    const sessions = await sessionModel
      .find({ user: userId })
      .select("-refreshTokenHash -user")
      .sort({ createdAt: -1 })
      .lean();

    // Prepare response
    const sessionHistory = sessions.map((session) => ({
      sessionId: session._id,

      ip: session.ip,
      userAgent: session.userAgent,

      loginAt: session.createdAt,
      logoutAt: session.loggedOutAt,

      isActive: !session.revoked && !session.loggedOutAt,

      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
    }));

    return res.status(200).json({
      success: true,
      message: "Session history fetched successfully",
      totalSessions: sessionHistory.length,
      sessions: sessionHistory,
    });
  } catch (error) {
    console.error("Get User Sessions Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch session history",
    });
  }
}
