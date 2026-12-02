using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EDAP.Api.Migrations
{
    /// <inheritdoc />
    public partial class ImproveWorkItemIdentity : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_WorkItems_Projects_ProjectId",
                table: "WorkItems");

            migrationBuilder.DropIndex(
                name: "IX_WorkItems_ProjectId_JiraIssueId",
                table: "WorkItems");

            migrationBuilder.AddColumn<int>(
                name: "DataSourceId",
                table: "WorkItems",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddUniqueConstraint(
                name: "AK_Projects_Id_DataSourceId",
                table: "Projects",
                columns: new[] { "Id", "DataSourceId" });

            migrationBuilder.CreateIndex(
                name: "IX_WorkItems_DataSourceId_JiraIssueId",
                table: "WorkItems",
                columns: new[] { "DataSourceId", "JiraIssueId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkItems_ProjectId_DataSourceId",
                table: "WorkItems",
                columns: new[] { "ProjectId", "DataSourceId" });

            migrationBuilder.AddForeignKey(
                name: "FK_WorkItems_DataSources_DataSourceId",
                table: "WorkItems",
                column: "DataSourceId",
                principalTable: "DataSources",
                principalColumn: "Id");

            migrationBuilder.AddForeignKey(
                name: "FK_WorkItems_Projects_ProjectId_DataSourceId",
                table: "WorkItems",
                columns: new[] { "ProjectId", "DataSourceId" },
                principalTable: "Projects",
                principalColumns: new[] { "Id", "DataSourceId" },
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_WorkItems_DataSources_DataSourceId",
                table: "WorkItems");

            migrationBuilder.DropForeignKey(
                name: "FK_WorkItems_Projects_ProjectId_DataSourceId",
                table: "WorkItems");

            migrationBuilder.DropIndex(
                name: "IX_WorkItems_DataSourceId_JiraIssueId",
                table: "WorkItems");

            migrationBuilder.DropIndex(
                name: "IX_WorkItems_ProjectId_DataSourceId",
                table: "WorkItems");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_Projects_Id_DataSourceId",
                table: "Projects");

            migrationBuilder.DropColumn(
                name: "DataSourceId",
                table: "WorkItems");

            migrationBuilder.CreateIndex(
                name: "IX_WorkItems_ProjectId_JiraIssueId",
                table: "WorkItems",
                columns: new[] { "ProjectId", "JiraIssueId" },
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_WorkItems_Projects_ProjectId",
                table: "WorkItems",
                column: "ProjectId",
                principalTable: "Projects",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }
    }
}
