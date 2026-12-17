import { Activity, Team, User, Workout } from '../models/index.js';

export async function listActivities() {
  return Activity.find().lean();
}

function badRequest(message: string) {
  return Object.assign(new Error(message), { status: 400 });
}

function isRecord(input: unknown): input is Record<string, unknown> {
  return typeof input === 'object' && input !== null && !Array.isArray(input);
}

export async function createActivity(input: unknown) {
  if (!isRecord(input)) throw badRequest('Activity details are required');

  const { userId, teamId, type, minutes } = input;
  if (
    typeof userId !== 'string' ||
    !/^[\da-f]{24}$/i.test(userId) ||
    typeof teamId !== 'string' ||
    !/^[\da-f]{24}$/i.test(teamId) ||
    typeof type !== 'string' ||
    type.trim().length === 0 ||
    typeof minutes !== 'number' ||
    !Number.isFinite(minutes) ||
    minutes <= 0
  ) {
    throw badRequest('Valid user, team, type, and positive minutes are required');
  }

  const [user, team] = await Promise.all([
    User.exists({ _id: userId }),
    Team.exists({ _id: teamId }),
  ]);
  if (!user || !team) throw badRequest('User or team does not exist');

  return Activity.create({
    user: userId,
    team: teamId,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input)) throw badRequest('Team details are required');

  const { name, mascot, members = [] } = input;
  if (typeof name !== 'string' || name.trim().length === 0) {
    throw badRequest('Team name is required');
  }
  if (typeof mascot !== 'string' || mascot.trim().length === 0) {
    throw badRequest('Team mascot is required');
  }
  if (!Array.isArray(members) || members.some((member) => typeof member !== 'string' || !/^[\da-f]{24}$/i.test(member))) {
    throw badRequest('Members must be valid user IDs');
  }

  const memberIds = [...new Set((members as string[]).map((member) => member.toLowerCase()))];
  if (memberIds.length > 0) {
    const memberCount = await User.countDocuments({ _id: { $in: memberIds } });
    if (memberCount !== memberIds.length) throw badRequest('One or more members do not exist');
  }

  const team = await Team.create({
    name: name.trim(),
    mascot: mascot.trim(),
    members: memberIds,
  });

  if (memberIds.length > 0) {
    await Promise.all([
      User.updateMany({ _id: { $in: memberIds } }, { $set: { team: team._id } }),
      Team.updateMany(
        { _id: { $ne: team._id }, members: { $in: memberIds } },
        { $pull: { members: { $in: memberIds } } },
      ),
    ]);
  }

  return team;
}

export async function getLeaderboard() {
  const teams = await Team.aggregate<{ teamName: string; totalPoints: number }>([
    {
      $lookup: {
        from: Activity.collection.name,
        localField: '_id',
        foreignField: 'team',
        as: 'activities',
      },
    },
    {
      $project: {
        _id: 0,
        teamName: '$name',
        totalPoints: { $sum: '$activities.points' },
      },
    },
    { $sort: { totalPoints: -1, teamName: 1 } },
  ]);

  return teams.map(({ teamName, totalPoints }, index) => ({
    rank: index + 1,
    teamName,
    totalPoints,
  }));
}

function focusForActivityType(type: string) {
  const normalizedType = type.trim().toLowerCase();
  const activityFocus: Record<string, string> = {
    run: 'endurance',
    running: 'endurance',
    cycle: 'endurance',
    cycling: 'endurance',
    bike: 'endurance',
    biking: 'endurance',
  };
  return activityFocus[normalizedType] ?? normalizedType;
}

export async function suggestWorkouts(email: string) {
  const user = await User.findOne({ email }).select('_id').lean();
  if (!user) throw badRequest('User does not exist');

  const [activityTypes, workouts] = await Promise.all([
    Activity.distinct('type', { user: user._id }),
    Workout.find().lean(),
  ]);
  const typesByFocus = new Map<string, string[]>();
  for (const type of activityTypes) {
    const focus = focusForActivityType(type);
    typesByFocus.set(focus, [...(typesByFocus.get(focus) ?? []), type]);
  }

  return workouts
    .map((workout, index) => ({
      workout,
      index,
      matchingTypes: typesByFocus.get(workout.focus.trim().toLowerCase()) ?? [],
    }))
    .filter(({ matchingTypes }) => matchingTypes.length > 0)
    .sort((left, right) => right.matchingTypes.length - left.matchingTypes.length || left.index - right.index)
    .map(({ workout, matchingTypes }) => ({
      ...workout,
      reason: `Recommended based on your ${matchingTypes.join(' and ')} activity.`,
    }));
}

export { User };
