import { recruiterInviteTemplate } from './recruiter-invite';

describe('recruiterInviteTemplate', () => {
  it('renders company name, inviter email, role, and escaped URL cleanly', () => {
    const rendered = recruiterInviteTemplate.render({
      companyName: 'Pacific Shipping <Lines>',
      roleLabel: 'Recruiter',
      invitedByEmail: 'admin@pacificshipping.com',
      inviteUrl: 'http://localhost:3000/company?inviteToken=abc123',
      expiresInHours: 72,
    });

    expect(rendered.subject).toContain('Pacific Shipping <Lines>');
    expect(rendered.html).toContain('Pacific Shipping &lt;Lines&gt;');
    expect(rendered.html).toContain('admin@pacificshipping.com');
    expect(rendered.text).toContain('http://localhost:3000/company?inviteToken=abc123');
  });
});
