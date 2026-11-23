import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { LeadsService } from '../../crm/leads/leads.service';
import { PipelinesService } from '../../crm/pipelines/pipelines.service';
import { TasksService } from '../../crm/tasks/tasks.service';
import { CrmAnalyticsService } from '../../crm/analytics/crm-analytics.service';
import { DiscoveryService } from '../../discovery/discovery.service';
import { TelegramApiService } from './telegram-api.service';
import { TELEGRAM_COMMANDS } from '@flowreach/shared';

@Injectable()
export class TelegramCommandService {
  private readonly logger = new Logger(TelegramCommandService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly leadsService: LeadsService,
    private readonly pipelinesService: PipelinesService,
    private readonly tasksService: TasksService,
    private readonly crmAnalyticsService: CrmAnalyticsService,
    private readonly discoveryService: DiscoveryService,
    private readonly apiService: TelegramApiService,
  ) {}

  async handleCommand(
    token: string,
    chatId: string | number,
    command: string,
    args: string,
    context: any,
  ) {
    const { user, organisation } = context;
    const orgId = organisation.id;
    const userId = user.id;

    switch (command.toLowerCase()) {
      case '/start':
        return this.handleStart(token, chatId, user, organisation);

      case '/help':
        return this.handleHelp(token, chatId);

      case '/dashboard':
        return this.handleDashboard(token, chatId, orgId);

      case '/leads':
        return this.handleLeads(token, chatId, orgId, 1);

      case '/lead':
        return this.handleLeadDetail(token, chatId, orgId, args.trim());

      case '/pipeline':
        return this.handlePipeline(token, chatId, orgId);

      case '/tasks':
        return this.handleTasks(token, chatId, orgId, userId);

      case '/followups':
        return this.handleFollowups(token, chatId, orgId, userId);

      case '/notifications':
        return this.handleNotifications(token, chatId, orgId, userId);

      case '/search':
        return this.handleSearch(token, chatId, orgId, args.trim());

      case '/discover':
        return this.handleDiscoverPrompt(token, chatId);

      case '/organisation':
        return this.handleOrganisationInfo(token, chatId, user, organisation);

      case '/switchorg':
        return this.handleSwitchOrgPrompt(token, chatId, user);

      case '/profile':
        return this.handleProfile(token, chatId, user, context.link);

      case '/settings':
        return this.handleSettings(token, chatId, userId, orgId);

      case '/unlink':
        return this.handleUnlinkPrompt(token, chatId);

      case '/approvals':
        return this.handleApprovals(token, chatId, orgId);

      case '/workflows':
        return this.handleWorkflows(token, chatId, orgId);

      default:
        return this.apiService.sendMessage(
          token,
          chatId,
          `⚠️ Unknown command <b>${command}</b>. Use /help to see all available business commands.`,
        );
    }
  }

  private async handleStart(token: string, chatId: string | number, user: any, org: any) {
    const text =
      `🚀 <b>Welcome to FlowReach AI Business Assistant!</b>\n\n` +
      `You are linked as <b>${user.firstName} ${user.lastName}</b> (${user.email})\n` +
      `Active Organisation: <b>${org.name}</b>\n\n` +
      `<b>Quick Commands:</b>\n` +
      `• /dashboard - View live sales & pipeline summary\n` +
      `• /leads - Browse recent CRM opportunities\n` +
      `• /tasks - View pending follow-up tasks\n` +
      `• /pipeline - Inspect sales stages and revenue\n` +
      `• /switchorg - Switch between your organizations\n\n` +
      `💬 <i>You can also ask questions naturally! For example:</i>\n` +
      `"Find 50 construction companies in Lagos" or "What is our pipeline value?"`;

    return this.apiService.sendMessage(token, chatId, text);
  }

  private async handleHelp(token: string, chatId: string | number) {
    let text = `📋 <b>FlowReach AI Command Directory:</b>\n\n`;
    TELEGRAM_COMMANDS.forEach((c) => {
      text += `/${c.command} - ${c.description}\n`;
    });
    text += `\n💡 <i>Or chat in plain English to search CRM leads, review deals, and run discovery!</i>`;
    return this.apiService.sendMessage(token, chatId, text);
  }

  private async handleDashboard(token: string, chatId: string | number, orgId: string) {
    const metrics = await this.crmAnalyticsService.getMetrics(orgId);

    const text =
      `📊 <b>Executive Sales Dashboard (${metrics.totalLeads} Total Leads)</b>\n\n` +
      `💰 <b>Pipeline Value:</b> $${metrics.totalPipelineValue.toLocaleString()}\n` +
      `🏆 <b>Closed Revenue:</b> $${metrics.closedRevenue.toLocaleString()}\n` +
      `🎯 <b>Win Rate:</b> ${metrics.conversionRatePercent}%\n` +
      `⭐️ <b>Avg Lead Score:</b> ${metrics.averageLeadScore}/100\n` +
      `⚠️ <b>Overdue Tasks:</b> ${metrics.overdueTasksCount}\n\n` +
      `Use /leads or /pipeline for detailed stage metrics.`;

    const replyMarkup = {
      inline_keyboard: [
        [
          { text: '📋 View Leads', callback_data: 'cmd_leads' },
          { text: '📈 View Pipeline', callback_data: 'cmd_pipeline' },
        ],
        [
          { text: '⏰ Pending Tasks', callback_data: 'cmd_tasks' },
          { text: '🔍 New Discovery', callback_data: 'cmd_discover' },
        ],
      ],
    };

    return this.apiService.sendMessage(token, chatId, text, { replyMarkup });
  }

  async handleLeads(token: string, chatId: string | number, orgId: string, page = 1) {
    const limit = 5;
    const leadsRes = await this.leadsService.findAll(orgId, { page, limit });
    const leads = leadsRes.leads || [];
    const total = leadsRes.total || 0;
    const totalPages = Math.ceil(total / limit) || 1;

    if (leads.length === 0) {
      return this.apiService.sendMessage(
        token,
        chatId,
        `📭 No leads found in your CRM yet. Use /discover to find businesses or create one in the web dashboard.`,
      );
    }

    let text = `👥 <b>CRM Leads (Page ${page}/${totalPages} - ${total} Total):</b>\n\n`;
    leads.forEach((l: any, i: number) => {
      const idx = (page - 1) * limit + (i + 1);
      const stageName = l.stage?.name || 'New';
      text += `${idx}. <b>${l.businessName}</b> (Score: ${l.leadScore}/100)\n`;
      text += `   Stage: <i>${stageName}</i> | Value: $${(l.estimatedValue || 0).toLocaleString()}\n`;
      text += `   Details: /lead_${l.id.slice(0, 8)}\n\n`;
    });

    const buttons = [];
    const row = [];
    if (page > 1) {
      row.push({ text: '◀️ Prev', callback_data: `leads_page:${page - 1}` });
    }
    if (page < totalPages) {
      row.push({ text: 'Next ▶️', callback_data: `leads_page:${page + 1}` });
    }
    if (row.length > 0) buttons.push(row);

    return this.apiService.sendMessage(token, chatId, text, {
      replyMarkup: buttons.length > 0 ? { inline_keyboard: buttons } : undefined,
    });
  }

  private async handleLeadDetail(
    token: string,
    chatId: string | number,
    orgId: string,
    leadIdParam: string,
  ) {
    if (!leadIdParam) {
      return this.apiService.sendMessage(
        token,
        chatId,
        `ℹ️ Please provide a lead ID or prefix. E.g. /lead 12345678 or click a link from /leads.`,
      );
    }

    // Clean prefix like lead_
    const cleanId = leadIdParam.replace(/^lead_/, '');

    // Find lead by exact match or prefix
    const lead = await this.prisma.lead.findFirst({
      where: {
        organisationId: orgId,
        id: { startsWith: cleanId },
      },
      include: {
        stage: true,
        contacts: true,
        tasks: { where: { status: 'pending' }, take: 2 },
      },
    });

    if (!lead) {
      return this.apiService.sendMessage(
        token,
        chatId,
        `❌ Lead matching <code>${cleanId}</code> was not found in your active organisation.`,
      );
    }

    let text =
      `🏢 <b>${lead.businessName}</b>\n` +
      `<b>Stage:</b> ${lead.stage?.name || 'New'}\n` +
      `<b>Estimated Value:</b> $${(lead.estimatedValue || 0).toLocaleString()} ${lead.currency}\n` +
      `<b>AI Qualification Score:</b> ${lead.leadScore}/100 (${lead.scoreClassification.toUpperCase()})\n` +
      `<b>Priority:</b> ${lead.priority.toUpperCase()}\n\n`;

    if (lead.industry) text += `<b>Industry:</b> ${lead.industry}\n`;
    if (lead.city) text += `<b>Location:</b> ${lead.city}, ${lead.countryCode}\n`;
    if (lead.businessPhone) text += `<b>Phone:</b> ${lead.businessPhone}\n`;
    if (lead.businessEmail) text += `<b>Email:</b> ${lead.businessEmail}\n`;
    if (lead.website) text += `<b>Website:</b> ${lead.website}\n`;

    if (lead.contacts.length > 0) {
      text += `\n<b>Primary Contact:</b> ${lead.contacts[0].firstName} ${lead.contacts[0].lastName} (${lead.contacts[0].jobTitle || 'Executive'})\n`;
    }

    if (lead.tasks.length > 0) {
      text += `\n⏰ <b>Upcoming Task:</b> ${lead.tasks[0].title}`;
    }

    return this.apiService.sendMessage(token, chatId, text);
  }

  private async handlePipeline(token: string, chatId: string | number, orgId: string) {
    const pipeline = await this.pipelinesService.ensureDefaultPipeline(orgId);
    const stages = await this.prisma.pipelineStage.findMany({
      where: { pipelineId: pipeline.id },
      include: {
        _count: { select: { leads: true } },
      },
      orderBy: { orderIndex: 'asc' },
    });

    let text = `📈 <b>Sales Pipeline: ${pipeline.name}</b>\n\n`;
    stages.forEach((s) => {
      text += `• <b>${s.name}</b>: ${s._count.leads} deals (${s.winProbability}% win prob)\n`;
    });

    text += `\nUse /leads to review opportunities in these stages.`;
    return this.apiService.sendMessage(token, chatId, text);
  }

  private async handleTasks(
    token: string,
    chatId: string | number,
    orgId: string,
    userId: string,
  ) {
    const tasks = await this.tasksService.findAll(orgId, {
      status: 'pending',
      assignedUserId: userId,
    });

    if (tasks.length === 0) {
      return this.apiService.sendMessage(
        token,
        chatId,
        `✅ You have no pending tasks right now. Great job!`,
      );
    }

    let text = `⏰ <b>Your Pending Tasks (${tasks.length} Total):</b>\n\n`;
    const buttons: any[] = [];

    tasks.slice(0, 5).forEach((t: any, i: number) => {
      const company = t.lead?.businessName ? `[${t.lead.businessName}] ` : '';
      const due = t.dueDate ? ` (Due: ${new Date(t.dueDate).toLocaleDateString()})` : '';
      text += `${i + 1}. <b>${t.title}</b> ${company}${due}\n`;
      buttons.push([
        { text: `✓ Complete #${i + 1}`, callback_data: `task_complete:${t.id}` },
      ]);
    });

    return this.apiService.sendMessage(token, chatId, text, {
      replyMarkup: { inline_keyboard: buttons },
    });
  }

  private async handleFollowups(
    token: string,
    chatId: string | number,
    orgId: string,
    userId: string,
  ) {
    const tasks = await this.tasksService.findAll(orgId, {
      assignedUserId: userId,
      status: 'pending',
    });

    const now = new Date();
    const overdue = tasks.filter((t: any) => t.dueDate && new Date(t.dueDate) < now);

    let text = `🗓 <b>Customer Follow-Up Summary:</b>\n\n`;
    text += `🚨 <b>Overdue Items:</b> ${overdue.length}\n`;
    text += `⏳ <b>Pending Actions:</b> ${tasks.length}\n\n`;

    if (overdue.length > 0) {
      text += `<b>Top Overdue Follow-ups:</b>\n`;
      overdue.slice(0, 3).forEach((t: any) => {
        text += `• ⚠️ <b>${t.title}</b> - ${t.lead?.businessName || 'Lead'}\n`;
      });
      text += `\n`;
    }

    text += `Use /tasks to review and complete actions.`;
    return this.apiService.sendMessage(token, chatId, text);
  }

  private async handleNotifications(
    token: string,
    chatId: string | number,
    orgId: string,
    userId: string,
  ) {
    const notifs = await this.prisma.crmNotification.findMany({
      where: { organisationId: orgId, userId },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });

    if (notifs.length === 0) {
      return this.apiService.sendMessage(
        token,
        chatId,
        `🔕 You have no recent notifications.`,
      );
    }

    let text = `🔔 <b>Recent Notifications:</b>\n\n`;
    notifs.forEach((n) => {
      const readIcon = n.isRead ? '▫️' : '🔹';
      text += `${readIcon} <b>${n.title}</b>\n${n.message}\n<i>${new Date(n.createdAt).toLocaleString()}</i>\n\n`;
    });

    return this.apiService.sendMessage(token, chatId, text);
  }

  private async handleSearch(
    token: string,
    chatId: string | number,
    orgId: string,
    query: string,
  ) {
    if (!query) {
      return this.apiService.sendMessage(
        token,
        chatId,
        `ℹ️ Please specify a search term. E.g. /search Solar or /search London`,
      );
    }

    const leadsRes = await this.leadsService.findAll(orgId, { search: query, limit: 5 });
    const leads = leadsRes.leads || [];

    if (leads.length === 0) {
      return this.apiService.sendMessage(
        token,
        chatId,
        `🔍 No CRM records found matching "<b>${query}</b>".`,
      );
    }

    let text = `🔍 <b>Found ${leads.length} leads matching "${query}":</b>\n\n`;
    leads.forEach((l: any, i: number) => {
      text += `${i + 1}. <b>${l.businessName}</b> ($${l.estimatedValue.toLocaleString()})\n`;
      text += `   Score: ${l.leadScore}/100 &bull; View: /lead_${l.id.slice(0, 8)}\n\n`;
    });

    return this.apiService.sendMessage(token, chatId, text);
  }

  private async handleDiscoverPrompt(token: string, chatId: string | number) {
    const text =
      `🌐 <b>Intelligent Business Discovery</b>\n\n` +
      `You can discover companies and leads worldwide directly through Telegram!\n\n` +
      `<b>Just type your search naturally:</b>\n` +
      `• <i>"Find 50 construction companies in Lagos"</i>\n` +
      `• <i>"Find real estate agencies in London"</i>\n` +
      `• <i>"Find hotels in Dubai with websites"</i>\n\n` +
      `FlowReach AI will interpret your criteria, request confirmation, and fetch verified business profiles.`;

    return this.apiService.sendMessage(token, chatId, text);
  }

  private async handleOrganisationInfo(
    token: string,
    chatId: string | number,
    user: any,
    org: any,
  ) {
    const text =
      `🏢 <b>Active Organisation Profile</b>\n\n` +
      `<b>Name:</b> ${org.name}\n` +
      `<b>Slug:</b> ${org.slug}\n` +
      `<b>Base Currency:</b> ${org.currency}\n` +
      `<b>Market:</b> ${org.countryCode}\n\n` +
      `To switch to another organisation, use /switchorg.`;

    return this.apiService.sendMessage(token, chatId, text);
  }

  private async handleSwitchOrgPrompt(token: string, chatId: string | number, user: any) {
    const memberships = await this.prisma.organisationMember.findMany({
      where: { userId: user.id, organisation: { status: 'active' } },
      include: { organisation: true },
    });

    if (memberships.length <= 1) {
      return this.apiService.sendMessage(
        token,
        chatId,
        `ℹ️ You belong to 1 organisation (<b>${memberships[0]?.organisation?.name || 'Default'}</b>). No other organisations available to switch to.`,
      );
    }

    let text = `🔄 <b>Select an organisation to operate:</b>\n\n`;
    const buttons = memberships.map((m) => [
      {
        text: `🏢 ${m.organisation.name}`,
        callback_data: `switch_org:${m.organisation.id}`,
      },
    ]);

    return this.apiService.sendMessage(token, chatId, text, {
      replyMarkup: { inline_keyboard: buttons },
    });
  }

  private async handleProfile(
    token: string,
    chatId: string | number,
    user: any,
    link: any,
  ) {
    const text =
      `👤 <b>Linked User Profile</b>\n\n` +
      `<b>Name:</b> ${user.firstName} ${user.lastName}\n` +
      `<b>Email:</b> ${user.email}\n` +
      `<b>Telegram ID:</b> <code>${link.telegramUserId}</code>\n` +
      `<b>Linked On:</b> ${new Date(link.linkedAt).toLocaleDateString()}\n\n` +
      `To disconnect this Telegram account, use /unlink.`;

    return this.apiService.sendMessage(token, chatId, text);
  }

  private async handleSettings(
    token: string,
    chatId: string | number,
    userId: string,
    orgId: string,
  ) {
    const text =
      `⚙️ <b>Telegram Interaction Preferences</b>\n\n` +
      `You can configure notification categories and quiet hours directly in the FlowReach AI Web Dashboard under <b>Settings &gt; Profile &gt; Telegram Integration</b>.`;

    return this.apiService.sendMessage(token, chatId, text);
  }

  private async handleUnlinkPrompt(token: string, chatId: string | number) {
    const text =
      `⚠️ <b>Are you sure you want to unlink your Telegram account?</b>\n\n` +
      `You will lose access to your organisation's CRM data and live notifications on Telegram until you re-link.`;

    const replyMarkup = {
      inline_keyboard: [
        [
          { text: '❌ Confirm Unlink', callback_data: 'confirm_unlink' },
          { text: 'Cancel', callback_data: 'cancel_unlink' },
        ],
      ],
    };

    return this.apiService.sendMessage(token, chatId, text, { replyMarkup });
  }

  private async handleApprovals(token: string, chatId: string | number, orgId: string) {
    const approvals = await this.prisma.automationApproval.findMany({
      where: { organisationId: orgId, status: 'pending' },
      take: 5,
      orderBy: { createdAt: 'desc' },
    });

    if (approvals.length === 0) {
      return this.apiService.sendMessage(
        token,
        chatId,
        `✅ <b>Approval Inbox Clear!</b>\n\nThere are no pending actions requiring human review.`,
      );
    }

    let text = `⚠️ <b>Pending Human Approvals (${approvals.length} items):</b>\n\n`;
    const buttons: any[] = [];

    approvals.forEach((a, i) => {
      text += `${i + 1}. <b>${a.actionType.toUpperCase()}</b> on <code>${a.targetEntity}</code>\n`;
      text += `   Risk: <i>${a.riskCategory}</i> | Status: <b>${a.status}</b>\n\n`;
      buttons.push([
        { text: `✅ Approve #${i + 1}`, callback_data: `approve:${a.id}` },
        { text: `❌ Reject #${i + 1}`, callback_data: `reject:${a.id}` },
      ]);
    });

    return this.apiService.sendMessage(token, chatId, text, {
      replyMarkup: { inline_keyboard: buttons },
    });
  }

  private async handleWorkflows(token: string, chatId: string | number, orgId: string) {
    const workflows = await this.prisma.automationWorkflow.findMany({
      where: { organisationId: orgId },
      take: 10,
      orderBy: { updatedAt: 'desc' },
    });

    if (workflows.length === 0) {
      return this.apiService.sendMessage(
        token,
        chatId,
        `⚙️ <b>No Workflows Configured</b>\n\nUse the FlowReach AI Web Dashboard to build automated workflows from our 12 pre-built templates!`,
      );
    }

    let text = `⚡ <b>Active Automation Workflows (${workflows.length}):</b>\n\n`;
    workflows.forEach((w, i) => {
      const statusIcon = w.isActive ? '🟢' : '⏸️';
      text += `${i + 1}. ${statusIcon} <b>${w.name}</b> (v${w.version})\n`;
      text += `   Trigger: <code>${w.triggerType}</code>\n\n`;
    });

    return this.apiService.sendMessage(token, chatId, text);
  }
}
